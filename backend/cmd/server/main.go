package main

import (
	"context"
	"errors"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	pathpkg "path"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"github.com/grpc-ecosystem/grpc-gateway/v2/runtime"
	"github.com/tribbae/backend/internal/account"
	"github.com/tribbae/backend/internal/admin"
	"github.com/tribbae/backend/internal/ai"
	"github.com/tribbae/backend/internal/applinks"
	"github.com/tribbae/backend/internal/auth"
	"github.com/tribbae/backend/internal/child"
	"github.com/tribbae/backend/internal/comment"
	"github.com/tribbae/backend/internal/config"
	"github.com/tribbae/backend/internal/db"
	"github.com/tribbae/backend/internal/folder"
	"github.com/tribbae/backend/internal/follow"
	"github.com/tribbae/backend/internal/httpx"
	"github.com/tribbae/backend/internal/indexnow"
	"github.com/tribbae/backend/internal/interceptor"
	"github.com/tribbae/backend/internal/link"
	"github.com/tribbae/backend/internal/mail"
	"github.com/tribbae/backend/internal/mcpserver"
	"github.com/tribbae/backend/internal/moderation"
	"github.com/tribbae/backend/internal/oauth"
	"github.com/tribbae/backend/internal/photo"
	"github.com/tribbae/backend/internal/preview"
	"github.com/tribbae/backend/internal/seo"
	"github.com/tribbae/backend/internal/shopping"
	"github.com/tribbae/backend/internal/tags"
	"github.com/tribbae/backend/internal/tribe"
	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"
	"google.golang.org/grpc/reflection"
	"google.golang.org/protobuf/encoding/protojson"

	pb "github.com/tribbae/backend/gen/tribbae/v1"
)

func main() {
	cfg := config.Load()
	if err := cfg.Validate(); err != nil {
		log.Fatalf("config: %v", err)
	}

	database, err := db.Connect(cfg.MongoURI, cfg.MongoDB)
	if err != nil {
		log.Fatalf("mongo connect: %v", err)
	}
	log.Println("connected to MongoDB")

	// Ensure MongoDB indexes exist
	if err := db.EnsureIndexes(context.Background(), database.DB()); err != nil {
		log.Fatalf("ensure indexes: %v", err)
	}

	// Ensure admin account exists
	if err := auth.EnsureAdminAccount(context.Background(), database.Col("users"), cfg.AdminPassword); err != nil {
		log.Fatalf("ensure admin account: %v", err)
	}

	// Services
	authSvc := auth.NewService(database.Col("users"), cfg.JWTSecret)
	folderSvc := folder.NewService(database.Col("folders"), database.Col("links"), database.Col("users"), strings.TrimRight(cfg.SiteURL, "/"))
	linkSvc := link.NewService(database.Col("links"), database.Col("folders"))
	childSvc := child.NewService(database.DB())
	// Tribu : ses membres partagent idées, dossiers et enfants
	tribeSvc := tribe.NewService(database.Col("tribes"), database.Col("users"), database.Col("tribe_invitations"))
	linkSvc.SetTribePeers(tribeSvc.Peers)
	// Tags par catégorie : listes de la tribu, complétées par les tags posés sur les idées
	tagSvc := tags.NewService(database.DB(), tribeSvc.Household, tribeSvc.Peers)
	linkSvc.SetTagsSeen(tagSvc.Ensure)
	folderSvc.SetTribePeers(tribeSvc.Peers)
	childSvc.SetTribePeers(tribeSvc.Peers)
	// Emails transactionnels (Brevo) : bienvenue, ajout à une tribu, suppression du compte
	mailer := mail.New(mail.NewSender(cfg.BrevoAPIKey, cfg.MailFrom, cfg.MailFromName), cfg.SiteURL, cfg.SupportEmail)
	// Liste de cadeaux : emails, et droit de voir l'idée pour réserver depuis l'app
	folderSvc.SetGifts(mailer, linkSvc.CanView)
	authSvc.SetNotifier(mailer)
	// Mot de passe oublié : lien vers l'écran « Nouveau mot de passe » du site
	// (ouvert dans l'application Android quand elle est installée)
	authSvc.SetPasswordReset(database.Col("password_resets"), strings.TrimRight(cfg.SiteURL, "/")+"/mot-de-passe/nouveau", mailer)
	// Confirmation de l'adresse : lien vers l'écran « Confirmer mon adresse »
	// du site (ou l'application). Publier et écrire à d'autres l'exigent.
	authSvc.SetEmailVerification(database.Col("email_verifications"), strings.TrimRight(cfg.SiteURL, "/")+"/verifier-email", mailer)
	linkSvc.SetEmailCheck(authSvc.RequireVerifiedEmail)
	folderSvc.SetEmailCheck(authSvc.RequireVerifiedEmail)
	tribeSvc.SetEmailVerifier(authSvc)
	// Invitations dans le cercle : lien vers l'écran « Rejoindre le cercle » du site
	folderSvc.SetInvitations(database.Col("folder_invitations"), strings.TrimRight(cfg.SiteURL, "/")+"/invitation-cercle", mailer, authSvc.MarkEmailVerified)
	// Invitations dans une tribu : lien vers l'écran « Rejoindre la tribu » du site
	tribeSvc.SetNotifier(mailer, strings.TrimRight(cfg.SiteURL, "/")+"/invitation")
	followSvc := follow.NewService(database.Col("follows"), database.Col("users"))
	commentSvc := comment.NewService(database.Col("comments"), database.Col("links"), database.Col("users"))
	// Supprimer un commentaire : son auteur, ou l'auteur de l'idée et sa tribu
	commentSvc.SetTribePeers(tribeSvc.Peers)
	aiSvc := ai.NewService(ai.Config{
		OllamaURL:       cfg.OllamaURL,
		OllamaModel:     cfg.OllamaModel,
		OllamaKeepAlive: cfg.OllamaKeepAlive,
		OllamaNumThread: cfg.OllamaNumThread,
	})
	// Télécharge (si besoin) et charge le modèle local sans retarder le démarrage
	go aiSvc.Warmup(context.Background())
	// Images d'Instagram, Facebook, TikTok : leurs adresses expirent, on en garde
	// une copie comme une photo de l'auteur de l'idée (voir link/mirror.go)
	photoSvc := photo.NewService(database.DB())
	photoBase := strings.TrimRight(cfg.SiteURL, "/") + photo.Path
	linkSvc.SetImageMirror(func(ctx context.Context, ownerID, imageURL string) (string, error) {
		token, err := photoSvc.SaveFrom(ctx, ownerID, imageURL)
		if errors.Is(err, photo.ErrSourceGone) || errors.Is(err, photo.ErrUnsupported) {
			return "", errors.Join(link.ErrImageGone, err)
		}
		if err != nil {
			return "", err
		}
		return photoBase + token, nil
	})
	// Rattrape en continu l'image des idées qui n'en ont pas et copie celles qui
	// expirent (lots de 20 toutes les 10 min)
	go linkSvc.RunImageBackfill(context.Background(), 10*time.Minute, 20)
	go func() {
		if st, err := tagSvc.Migrate(context.Background()); err != nil {
			log.Printf("tags migration: %v", err)
		} else if st.Links > 0 {
			log.Printf("tags migration: %d ideas, %d tags matched, %d added", st.Links, st.Matched, st.Added)
		}
	}()
	go func() {
		if n, err := linkSvc.MigrateIdeaCategory(context.Background()); err != nil {
			log.Printf("idea category migration: %v", err)
		} else if n > 0 {
			log.Printf("idea category migration: %d ideas moved to activite", n)
		}
	}()
	go func() {
		if n, err := linkSvc.MigrateFavorites(context.Background()); err != nil {
			log.Printf("favorites migration: %v", err)
		} else if n > 0 {
			log.Printf("favorites migration: %d ideas", n)
		}
	}()

	// Handlers (gRPC servers)
	authH := auth.NewHandler(authSvc)
	folderH := folder.NewHandler(folderSvc)
	linkH := link.NewHandler(linkSvc)
	childH := child.NewHandler(childSvc)
	followH := follow.NewHandler(followSvc)
	commentH := comment.NewHandler(commentSvc, linkSvc.CanView)
	// Modération : signalements (email à l'administration), blocage entre comptes
	modSvc := moderation.NewService(database.DB())
	modSvc.SetNotifier(mailer.Reports(auth.AdminEmail))
	modSvc.SetAccess(linkSvc.CanView, tribeSvc.Peers)
	linkH.SetBlocked(modSvc.BlockedSet)
	commentH.SetBlocked(modSvc.BlockedSet)
	folderH.SetBlocked(modSvc.BlockedSet)
	moderationH := moderation.NewHandler(modSvc)
	adminH := admin.NewHandler(authSvc, admin.NewStatsService(database.Col("links"), database.Col("users")), modSvc)
	tribeH := tribe.NewHandler(tribeSvc)
	// Les courses : une liste par tribu
	shoppingH := shopping.NewHandler(shopping.NewService(database.DB(), tribeSvc.Household, tribeSvc.Peers, linkSvc.CanView))

	// Extrait le userID du header Authorization pour les routes HTTP hors gateway
	bearerUser := func(r *http.Request) (string, error) {
		token, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
		if !ok || token == "" {
			return "", errors.New("missing bearer token")
		}
		return authSvc.ValidateToken(token)
	}

	aiH := ai.NewHandler(aiSvc, bearerUser)
	// Droits RGPD : export des données et suppression du compte
	accountSvc := account.NewService(database.DB(), tribeSvc)
	accountSvc.SetNotifier(mailer)
	accountH := account.NewHandler(accountSvc, authSvc, bearerUser)
	// Photos des idées (GridFS) ; celles qu'aucune idée n'utilise sont effacées après un jour
	photoH := photo.NewHandler(photoSvc, bearerUser)
	go photoSvc.RunCleanup(context.Background(), 6*time.Hour, 24*time.Hour)
	// Applications connectées (connecteur Claude) : serveur d'autorisation
	// OAuth 2.1 du serveur MCP. Coupé par défaut (MCP_ENABLED) : ses routes
	// répondent alors 404.
	siteURL := strings.TrimRight(cfg.SiteURL, "/")
	oauthSvc := oauth.NewService(database.DB(), oauth.Config{
		Issuer:       siteURL,
		Resource:     siteURL + "/mcp",
		RedirectURIs: cfg.OAuthRedirectURIs,
	})
	oauthSvc.SetSessionCheck(authSvc.SessionValid)
	// « Applications connectées » : voir et retirer les accès, même serveur coupé
	appsH := oauth.NewAppsHandler(oauthSvc, linkSvc)
	var oauthH, mcpH http.Handler = http.NotFoundHandler(), http.NotFoundHandler()
	if cfg.MCPEnabled {
		oauthH = oauth.NewHandler(oauthSvc, bearerUser, !cfg.IsLocal())
		// Serveur MCP : list_folders, list_links, create_link (idées privées)
		mcpSrv := mcpserver.New(mcpserver.Config{
			SiteURL:             siteURL,
			ResourceMetadataURL: siteURL + oauth.PathPRMetadata + mcpserver.Path,
			AllowedOrigins:      append([]string{siteURL}, cfg.MCPAllowedOrigins...),
			RequireHTTPS:        !cfg.IsLocal(),
			DailyQuota:          cfg.MCPDailyQuota,
		}, linkSvc, folderSvc, mcpserver.NewAudit(database.Col(mcpserver.AuditCollection)))
		mcpH = mcpSrv.Handler(oauthSvc)
		log.Println("MCP enabled: OAuth authorization server on /oauth, MCP server on /mcp")
	}

	// Serveur gRPC
	grpcServer := grpc.NewServer(
		grpc.ChainUnaryInterceptor(
			interceptor.UnaryAuth(authSvc),
			interceptor.UnaryAdminAuth(authSvc),
		),
	)
	pb.RegisterAuthServiceServer(grpcServer, authH)
	pb.RegisterFolderServiceServer(grpcServer, folderH)
	pb.RegisterLinkServiceServer(grpcServer, linkH)
	pb.RegisterChildServiceServer(grpcServer, childH)
	pb.RegisterFollowServiceServer(grpcServer, followH)
	pb.RegisterCommentServiceServer(grpcServer, commentH)
	pb.RegisterAdminServiceServer(grpcServer, adminH)
	pb.RegisterTribeServiceServer(grpcServer, tribeH)
	pb.RegisterConnectedAppServiceServer(grpcServer, appsH)
	pb.RegisterModerationServiceServer(grpcServer, moderationH)
	pb.RegisterShoppingServiceServer(grpcServer, shoppingH)
	pb.RegisterTagServiceServer(grpcServer, tags.NewHandler(tagSvc))
	reflection.Register(grpcServer)

	grpcAddr := ":" + cfg.GRPCPort
	lis, err := net.Listen("tcp", grpcAddr)
	if err != nil {
		log.Fatalf("failed to listen: %v", err)
	}
	go func() {
		log.Printf("gRPC server listening on %s", grpcAddr)
		if err := grpcServer.Serve(lis); err != nil {
			log.Fatalf("gRPC serve: %v", err)
		}
	}()

	// grpc-gateway HTTP mux
	ctx := context.Background()
	mux := runtime.NewServeMux(
		runtime.WithMarshalerOption(runtime.MIMEWildcard, &runtime.JSONPb{
			MarshalOptions: protojson.MarshalOptions{
				UseEnumNumbers:  false,
				EmitUnpopulated: false,
			},
			UnmarshalOptions: protojson.UnmarshalOptions{
				DiscardUnknown: true,
			},
		}),
		runtime.WithErrorHandler(runtime.DefaultHTTPErrorHandler),
	)
	opts := []grpc.DialOption{grpc.WithTransportCredentials(insecure.NewCredentials())}

	if err := pb.RegisterAuthServiceHandlerFromEndpoint(ctx, mux, grpcAddr, opts); err != nil {
		log.Fatalf("register auth gateway: %v", err)
	}
	if err := pb.RegisterFolderServiceHandlerFromEndpoint(ctx, mux, grpcAddr, opts); err != nil {
		log.Fatalf("register folder gateway: %v", err)
	}
	if err := pb.RegisterLinkServiceHandlerFromEndpoint(ctx, mux, grpcAddr, opts); err != nil {
		log.Fatalf("register link gateway: %v", err)
	}
	if err := pb.RegisterChildServiceHandlerFromEndpoint(ctx, mux, grpcAddr, opts); err != nil {
		log.Fatalf("register child gateway: %v", err)
	}
	if err := pb.RegisterFollowServiceHandlerFromEndpoint(ctx, mux, grpcAddr, opts); err != nil {
		log.Fatalf("register follow gateway: %v", err)
	}
	if err := pb.RegisterCommentServiceHandlerFromEndpoint(ctx, mux, grpcAddr, opts); err != nil {
		log.Fatalf("register comment gateway: %v", err)
	}
	if err := pb.RegisterAdminServiceHandlerFromEndpoint(ctx, mux, grpcAddr, opts); err != nil {
		log.Fatalf("register admin gateway: %v", err)
	}
	if err := pb.RegisterTribeServiceHandlerFromEndpoint(ctx, mux, grpcAddr, opts); err != nil {
		log.Fatalf("register tribe gateway: %v", err)
	}
	if err := pb.RegisterConnectedAppServiceHandlerFromEndpoint(ctx, mux, grpcAddr, opts); err != nil {
		log.Fatalf("register connected apps gateway: %v", err)
	}
	if err := pb.RegisterModerationServiceHandlerFromEndpoint(ctx, mux, grpcAddr, opts); err != nil {
		log.Fatalf("register moderation gateway: %v", err)
	}
	if err := pb.RegisterShoppingServiceHandlerFromEndpoint(ctx, mux, grpcAddr, opts); err != nil {
		log.Fatalf("register shopping gateway: %v", err)
	}
	if err := pb.RegisterTagServiceHandlerFromEndpoint(ctx, mux, grpcAddr, opts); err != nil {
		log.Fatalf("register tag gateway: %v", err)
	}

	// Limites de débit par IP sur les routes sensibles (force brute, coût IA, requêtes sortantes)
	authLimiter := httpx.NewRateLimiter(10, time.Minute)
	costlyLimiter := httpx.NewRateLimiter(20, time.Minute)
	photoLimiter := httpx.NewRateLimiter(30, time.Minute)
	oauthLimiter := httpx.NewRateLimiter(60, time.Minute)

	appLinksH, err := applinks.Handler(cfg.AndroidCertFingerprints)
	if err != nil {
		log.Fatalf("applinks: %v", err)
	}

	// IndexNow : Bing, Yandex… prévenus quand une idée ou un dossier public change
	pinger := indexnow.New(cfg.SiteURL, cfg.IndexNowKey)
	if pinger != nil {
		linkSvc.SetPublicChange(pinger.Notify)
		folderSvc.SetPublicChange(pinger.Notify)
		go pinger.Run(context.Background())
	}
	seoOpts := seo.Options{GoogleVerification: cfg.GoogleSiteVerification, BingVerification: cfg.BingSiteVerification, SameAs: cfg.SiteSameAs}
	var handler http.Handler = withSPA(mux, cfg.SiteURL, seo.NewSource(linkSvc, folderSvc), seoOpts, pinger)
	// Avant le fallback de l'application : servi tel quel, en JSON, même sans frontend
	handler = withAppLinks(appLinksH, handler)
	handler = withPreview(preview.Handler(bearerUser), handler)
	handler = withAI(aiH, handler)
	handler = withAccount(accountH, handler)
	handler = withOAuth(oauthH, handler)
	handler = withMCP(mcpH, handler)
	handler = httpx.Limit(oauthLimiter, map[string]bool{oauth.PathAuthorize: true, oauth.PathToken: true, oauth.PathRevoke: true, oauth.PathConsentInfo: true}, handler)
	// Liste de cadeaux : réserver / annuler sans compte, 30 par minute et par IP
	giftLimiter := httpx.NewRateLimiter(30, time.Minute)
	handler = httpx.LimitMatch(giftLimiter, "gifts", func(p string) bool {
		return p == "/v1/gifts/manage" || (strings.HasPrefix(p, "/v1/share/") && strings.HasSuffix(p, "/reservation"))
	}, handler)
	handler = httpx.Limit(costlyLimiter, map[string]bool{"/v1/ai/generate": true, "/v1/links/preview": true, "/v1/tribe/members": true, "/v1/circle/invitations": true}, handler)
	handler = httpx.Limit(authLimiter, map[string]bool{"/v1/auth/login": true, "/v1/auth/register": true, "/v1/auth/refresh": true, "/v1/auth/password/forgot": true, "/v1/auth/password/reset": true, "/v1/auth/email/verify": true, "/v1/auth/email/resend": true, account.DeletePath: true, oauth.PathRegister: true, oauth.PathConsent: true}, handler)
	handler = httpx.MaxBody(1<<20, handler)
	// Les photos ont leur propre limite de taille (photo.MaxUpload), hors MaxBody
	handler = httpx.Limit(photoLimiter, map[string]bool{photo.UploadPath: true}, withPhotos(photoH, handler))
	handler = httpx.CORS(cfg.AllowedOrigins, handler)
	// Ancien domaine et www : tout redirige vers SITE_URL
	handler = httpx.CanonicalHost(cfg.SiteURL, cfg.RedirectHosts, handler)
	handler = httpx.SecurityHeaders(handler)

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           handler,
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       30 * time.Second,
		// La génération IA peut durer jusqu'à 2 minutes
		WriteTimeout: 3 * time.Minute,
		IdleTimeout:  2 * time.Minute,
	}

	go func() {
		log.Printf("HTTP server listening on %s", srv.Addr)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("http serve: %v", err)
		}
	}()

	// Arrêt propre sur SIGINT/SIGTERM (déploiements, docker stop)
	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)
	<-stop
	log.Println("shutting down...")
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	_ = srv.Shutdown(shutdownCtx)
	grpcServer.GracefulStop()
	// Laisse partir les emails en cours (confirmation de suppression…)
	mailer.Wait(shutdownCtx)
}

func withAI(aiH http.Handler, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/v1/ai/generate" && r.Method == http.MethodPost {
			aiH.ServeHTTP(w, r)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func withAccount(accountH http.Handler, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == account.ExportPath || r.URL.Path == account.DeletePath {
			accountH.ServeHTTP(w, r)
			return
		}
		next.ServeHTTP(w, r)
	})
}

// withOAuth envoie au serveur d'autorisation ses adresses (/oauth/*,
// /.well-known/oauth-*, API de la page de consentement).
func withOAuth(oauthH http.Handler, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if oauth.Handles(r.URL.Path) {
			oauthH.ServeHTTP(w, r)
			return
		}
		next.ServeHTTP(w, r)
	})
}

// withMCP envoie /mcp au serveur MCP (404 quand MCP_ENABLED est désactivé).
func withMCP(mcpH http.Handler, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == mcpserver.Path {
			mcpH.ServeHTTP(w, r)
			return
		}
		next.ServeHTTP(w, r)
	})
}

// withAppLinks sert /.well-known/assetlinks.json (liens du site ouverts dans l'app Android).
func withAppLinks(appLinksH http.Handler, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == applinks.Path {
			appLinksH.ServeHTTP(w, r)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func withPhotos(photoH http.Handler, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == photo.UploadPath || strings.HasPrefix(r.URL.Path, photo.Path) {
			photoH.ServeHTTP(w, r)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func withPreview(preview http.HandlerFunc, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/v1/links/preview" && r.Method == http.MethodGet {
			preview(w, r)
			return
		}
		next.ServeHTTP(w, r)
	})
}

// withSPA sert les fichiers statiques du frontend depuis /public.
// Si le fichier n'existe pas, renvoie index.html (SPA fallback).
func withSPA(apiHandler http.Handler, siteURL string, content seo.Source, seoOpts seo.Options, pinger *indexnow.Client) http.Handler {
	// STATIC_DIR : pour lancer le serveur hors Docker sur un build local du frontend
	staticDir := os.Getenv("STATIC_DIR")
	if staticDir == "" {
		staticDir = "/public"
	}

	// Si le dossier n'existe pas, on ne sert que l'API
	if _, err := os.Stat(staticDir); os.IsNotExist(err) {
		log.Println("No /public directory found, serving API only")
		return apiHandler
	}

	log.Printf("Serving frontend from %s", staticDir)
	fs := http.FileServer(http.Dir(staticDir))
	// Pages rendues pour les moteurs et assistants IA (en-tête et contenu propres
	// à chaque adresse), plan du site et llms.txt
	pages, err := seo.New(siteURL, staticDir, content, seoOpts)
	if err != nil {
		log.Fatalf("seo: %v", err)
	}
	sitemap, llms, llmsFull := pages.Sitemap(), pages.LLMs(), pages.LLMsFull()

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Les routes API passent directement au handler gRPC-gateway
		if strings.HasPrefix(r.URL.Path, "/v1/") {
			apiHandler.ServeHTTP(w, r)
			return
		}

		switch r.URL.Path {
		case "/sitemap.xml":
			sitemap(w, r)
			return
		case "/llms.txt":
			llms(w, r)
			return
		case "/llms-full.txt":
			llmsFull(w, r)
			return
		}
		// Fichier de clé IndexNow : prouve que les notifications viennent du site
		if pinger != nil && r.URL.Path == pinger.KeyPath() {
			w.Header().Set("Content-Type", "text/plain; charset=utf-8")
			_, _ = w.Write([]byte(pinger.Key()))
			return
		}

		// Essayer de servir le fichier statique
		// path.Clean sur un chemin absolu supprime les "..": on reste dans staticDir
		path := filepath.Join(staticDir, filepath.FromSlash(pathpkg.Clean("/"+r.URL.Path)))
		if info, err := os.Stat(path); err == nil && !info.IsDir() {
			fs.ServeHTTP(w, r)
			return
		}

		// Application : index.html avec l'en-tête et le contenu de l'adresse
		pages.ServeHTML(w, r)
	})
}
