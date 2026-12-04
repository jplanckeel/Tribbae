package link

import (
	"context"
	"errors"
	"log"
	"slices"
	"time"

	"github.com/tribbae/backend/internal/tags"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

type Link struct {
	ID          bson.ObjectID `bson:"_id,omitempty"    json:"id"`
	OwnerID     string        `bson:"owner_id"         json:"owner_id"`
	FolderID    string        `bson:"folder_id"        json:"folder_id"`
	Title       string        `bson:"title"            json:"title"`
	URL         string        `bson:"url"              json:"url"`
	Description string        `bson:"description"      json:"description"`
	Category    string        `bson:"category"         json:"category"`
	Tags        []string      `bson:"tags"             json:"tags"`
	AgeRange    string        `bson:"age_range"        json:"age_range"`
	Location    string        `bson:"location"         json:"location"`
	Price       string        `bson:"price"            json:"price"`
	ImageURL    string        `bson:"image_url"        json:"image_url"`
	// ImageSource : adresse d'origine d'une image copiée chez Tribbae (voir mirror.go)
	ImageSource     string   `bson:"image_source,omitempty" json:"-"`
	EventDate       int64    `bson:"event_date"       json:"event_date"`
	ReminderEnabled bool     `bson:"reminder_enabled" json:"reminder_enabled"`
	Rating          int32    `bson:"rating"           json:"rating"`
	Ingredients     []string `bson:"ingredients"      json:"ingredients"`
	// Recette : nombre de personnes prévu par les ingrédients (0 = non précisé)
	Servings   int32  `bson:"servings,omitempty" json:"servings,omitempty"`
	Visibility string `bson:"visibility"       json:"visibility"` // "private" | "public"
	// Hidden : retirée par la modération. Son auteur la garde, sans pouvoir la
	// republier ni l'exposer dans un dossier public.
	Hidden    bool      `bson:"hidden,omitempty" json:"hidden,omitempty"`
	Favorite  bool      `bson:"favorite"         json:"favorite"`
	CreatedAt time.Time `bson:"created_at"       json:"created_at"`
	UpdatedAt time.Time `bson:"updated_at"       json:"updated_at"`
	// Provenance : "mcp" pour une idée ajoutée par une application connectée
	// (Claude), avec l'identifiant de son client OAuth. Absente sinon, et
	// jamais modifiée ensuite (Update ne touche pas ces champs).
	CreatedVia    string `bson:"created_via,omitempty"     json:"created_via,omitempty"`
	OAuthClientID string `bson:"oauth_client_id,omitempty" json:"oauth_client_id,omitempty"`
	// « C'est fait » (done.go) : « À refaire », et « Pas cette fois » répondu au
	// rappel d'une sortie passée. Update ne touche pas ces champs.
	Redo                bool `bson:"redo,omitempty"                  json:"redo,omitempty"`
	DonePromptDismissed bool `bson:"done_prompt_dismissed,omitempty" json:"done_prompt_dismissed,omitempty"`

	// tagLabels : tags reçus, avec leur libellé (sanitize) ; non enregistré
	tagLabels []tags.Tag
}

// CreatedViaMCP marque les idées ajoutées par le serveur MCP.
const CreatedViaMCP = "mcp"

type LinkLike struct {
	ID        bson.ObjectID `bson:"_id,omitempty"`
	LinkID    string        `bson:"link_id"`
	UserID    string        `bson:"user_id"`
	CreatedAt time.Time     `bson:"created_at"`
}

type Service struct {
	peers       func(ctx context.Context, userID string) []string
	verified    func(ctx context.Context, userID string) error
	col         *mongo.Collection
	folderCol   *mongo.Collection
	linkLikeCol *mongo.Collection
	userCol     *mongo.Collection
	mirror      ImageMirror
	// publicChanged : une page publique d'idée a changé (moteurs de recherche, IndexNow)
	publicChanged func(paths ...string)
	// tagsSeen : tags posés sur une idée, ajoutés à la liste de la tribu s'ils n'y sont pas
	tagsSeen func(ctx context.Context, userID, category string, ts []tags.Tag) error
}

// SetTagsSeen branche les listes de tags par catégorie (tags.Service.Ensure).
func (s *Service) SetTagsSeen(f func(ctx context.Context, userID, category string, ts []tags.Tag) error) {
	s.tagsSeen = f
}

// seeTags : un tag posé sur une idée rejoint la liste de sa catégorie pour la
// tribu (« Autre » à l'ajout, application hors ligne). Un échec ne fait pas
// échouer l'enregistrement de l'idée.
func (s *Service) seeTags(ctx context.Context, userID string, l *Link) {
	if s.tagsSeen == nil || len(l.tagLabels) == 0 {
		return
	}
	if err := s.tagsSeen(ctx, userID, l.Category, l.tagLabels); err != nil {
		log.Printf("link: tags of %s: %v", l.ID.Hex(), err)
	}
}

// SetPublicChange branche la notification des pages publiques modifiées
// (création, modification ou retrait d'une idée publique).
func (s *Service) SetPublicChange(f func(paths ...string)) { s.publicChanged = f }

func (s *Service) notifyPublic(id bson.ObjectID, public bool) {
	if public && s.publicChanged != nil {
		s.publicChanged("/links/" + id.Hex())
	}
}

func NewService(col *mongo.Collection, folderCol *mongo.Collection) *Service {
	return &Service{
		col:         col,
		folderCol:   folderCol,
		linkLikeCol: col.Database().Collection("link_likes"),
		userCol:     col.Database().Collection("users"),
	}
}

// SetTribePeers branche la tribu : peers(userID) retourne les comptes dont
// userID voit et modifie le contenu (lui compris). Sans tribu : lui seul.
func (s *Service) SetTribePeers(peers func(ctx context.Context, userID string) []string) {
	s.peers = peers
}

// SetEmailCheck branche la confirmation d'adresse : verified(userID) retourne
// auth.ErrEmailNotVerified tant que l'adresse du compte n'est pas confirmée.
// Publier une idée l'exige.
func (s *Service) SetEmailCheck(verified func(ctx context.Context, userID string) error) {
	s.verified = verified
}

func (s *Service) requireVerified(ctx context.Context, userID string) error {
	if s.verified == nil {
		return nil
	}
	return s.verified(ctx, userID)
}

func (s *Service) peerIDs(ctx context.Context, userID string) []string {
	if userID == "" {
		return nil
	}
	if s.peers == nil {
		return []string{userID}
	}
	return s.peers(ctx, userID)
}

// isPeer : le contenu de ownerID appartient à la tribu de userID (ou à lui).
func (s *Service) isPeer(ctx context.Context, userID, ownerID string) bool {
	if userID == "" || ownerID == "" {
		return false
	}
	if ownerID == userID {
		return true
	}
	for _, p := range s.peerIDs(ctx, userID) {
		if p == ownerID {
			return true
		}
	}
	return false
}

// accessibleFolderIDs retourne les IDs de dossiers auxquels l'utilisateur a accès
func (s *Service) accessibleFolderIDs(ctx context.Context, userID string) ([]string, error) {
	filter := bson.M{
		"$or": bson.A{
			bson.M{"owner_id": bson.M{"$in": s.peerIDs(ctx, userID)}},
			bson.M{"collaborators.user_id": userID},
		},
	}
	cursor, err := s.folderCol.Find(ctx, filter, options.Find().SetProjection(bson.M{"_id": 1}))
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var ids []string
	for cursor.Next(ctx) {
		var f struct {
			ID bson.ObjectID `bson:"_id"`
		}
		if err := cursor.Decode(&f); err == nil {
			ids = append(ids, f.ID.Hex())
		}
	}
	return ids, nil
}

// canAccessLink vérifie si l'utilisateur peut voir un lien : son auteur, tout
// le monde si le lien est public, les membres de son dossier, et les visiteurs
// d'un dossier public — mais seulement pour les idées du propriétaire du
// dossier (cf. folderAccess).
func (s *Service) canAccessLink(ctx context.Context, l *Link, userID string) bool {
	if s.isPeer(ctx, userID, l.OwnerID) {
		return true
	}
	if l.Visibility == "public" {
		return true
	}
	member, publicOwner := s.folderAccess(ctx, l.FolderID, userID)
	return member || (publicOwner != "" && l.OwnerID == publicOwner && !l.Hidden)
}

// CanView indique si l'utilisateur (éventuellement anonyme) peut voir le lien.
func (s *Service) CanView(ctx context.Context, linkID, userID string) bool {
	id, err := bson.ObjectIDFromHex(linkID)
	if err != nil {
		return false
	}
	var l Link
	if err := s.col.FindOne(ctx, bson.M{"_id": id}).Decode(&l); err != nil {
		return false
	}
	return s.canAccessLink(ctx, &l, userID)
}

// folderAccess décrit l'accès d'un utilisateur à un dossier : member s'il en
// est propriétaire ou collaborateur ; sinon, si le dossier est public,
// publicOwner est l'ID de son propriétaire.
//
// Rendre un dossier public est la décision de son propriétaire : elle publie
// ses propres idées, pas celles que ses collaborateurs y ont ajoutées (RGPD :
// chacun décide seul de publier son contenu). Celles-ci restent réservées aux
// membres, sauf si leur auteur les a lui-même rendues publiques.
func (s *Service) folderAccess(ctx context.Context, folderID, userID string) (member bool, publicOwner string) {
	fid, err := bson.ObjectIDFromHex(folderID)
	if err != nil {
		return false, ""
	}
	var f struct {
		OwnerID       string `bson:"owner_id"`
		Visibility    string `bson:"visibility"`
		Collaborators []struct {
			UserID string `bson:"user_id"`
		} `bson:"collaborators"`
	}
	if err := s.folderCol.FindOne(ctx, bson.M{"_id": fid}).Decode(&f); err != nil {
		return false, ""
	}
	if userID != "" {
		if s.isPeer(ctx, userID, f.OwnerID) {
			return true, ""
		}
		for _, c := range f.Collaborators {
			if c.UserID == userID {
				return true, ""
			}
		}
	}
	if f.Visibility == "public" {
		return false, f.OwnerID
	}
	return false, ""
}

// canEditFolder vérifie si l'utilisateur peut éditer dans un dossier
func (s *Service) canEditFolder(ctx context.Context, folderID, userID string) bool {
	if folderID == "" {
		return false
	}
	fid, err := bson.ObjectIDFromHex(folderID)
	if err != nil {
		return false
	}
	count, _ := s.folderCol.CountDocuments(ctx, bson.M{
		"_id": fid,
		"$or": bson.A{
			bson.M{"owner_id": bson.M{"$in": s.peerIDs(ctx, userID)}},
			bson.M{"collaborators": bson.M{"$elemMatch": bson.M{"user_id": userID, "role": "editor"}}},
		},
	})
	return count > 0
}

// CanEditFolder indique si l'utilisateur peut ajouter des idées dans un
// dossier (sa tribu en est propriétaire, ou il en est collaborateur éditeur).
func (s *Service) CanEditFolder(ctx context.Context, folderID, userID string) bool {
	return s.canEditFolder(ctx, folderID, userID)
}

// CountCreatedVia compte les idées qu'un compte a créées par une provenance
// (CreatedViaMCP) depuis since : quota journalier du serveur MCP.
func (s *Service) CountCreatedVia(ctx context.Context, ownerID, via string, since time.Time) (int64, error) {
	return s.col.CountDocuments(ctx, bson.M{"owner_id": ownerID, "created_via": via, "created_at": bson.M{"$gte": since}})
}

// byClient : idées qu'un compte a ajoutées par une application connectée.
func byClient(ownerID, clientID string) bson.M {
	return bson.M{"owner_id": ownerID, "created_via": CreatedViaMCP, "oauth_client_id": clientID}
}

// CountCreatedByClient compte les idées qu'un compte a ajoutées par une
// application connectée (écran « Applications connectées »).
func (s *Service) CountCreatedByClient(ctx context.Context, ownerID, clientID string) (int64, error) {
	return s.col.CountDocuments(ctx, byClient(ownerID, clientID))
}

// DeleteCreatedByClient efface les idées qu'un compte a ajoutées par une
// application connectée, avec les commentaires et « j'aime » qu'elles ont reçus.
func (s *Service) DeleteCreatedByClient(ctx context.Context, ownerID, clientID string) (int64, error) {
	cur, err := s.col.Find(ctx, byClient(ownerID, clientID), options.Find().SetProjection(bson.M{"_id": 1}))
	if err != nil {
		return 0, err
	}
	var docs []struct {
		ID bson.ObjectID `bson:"_id"`
	}
	if err := cur.All(ctx, &docs); err != nil {
		return 0, err
	}
	if len(docs) == 0 {
		return 0, nil
	}
	ids := make(bson.A, 0, len(docs))
	hexIDs := make(bson.A, 0, len(docs))
	for _, d := range docs {
		ids = append(ids, d.ID)
		hexIDs = append(hexIDs, d.ID.Hex())
	}
	for _, c := range []*mongo.Collection{s.linkLikeCol, s.col.Database().Collection("comments"), s.col.Database().Collection("gift_reservations"), s.dones()} {
		if _, err := c.DeleteMany(ctx, bson.M{"link_id": bson.M{"$in": hexIDs}}); err != nil {
			return 0, err
		}
	}
	res, err := s.col.DeleteMany(ctx, bson.M{"_id": bson.M{"$in": ids}, "owner_id": ownerID})
	if err != nil {
		return 0, err
	}
	return res.DeletedCount, nil
}

// folderIsPublic : le dossier est publié dans la communauté.
func (s *Service) folderIsPublic(ctx context.Context, folderID string) bool {
	fid, err := bson.ObjectIDFromHex(folderID)
	if err != nil {
		return false
	}
	n, _ := s.folderCol.CountDocuments(ctx, bson.M{"_id": fid, "visibility": "public"})
	return n > 0
}

func (s *Service) Create(ctx context.Context, ownerID string, l *Link) (*Link, error) {
	if err := l.sanitize(); err != nil {
		return nil, err
	}
	if l.FolderID != "" && !s.canEditFolder(ctx, l.FolderID, ownerID) {
		return nil, ErrForbidden
	}
	// Une idée publique, ou rangée dans un dossier public, est publiée
	if l.Visibility == "public" || (l.FolderID != "" && s.folderIsPublic(ctx, l.FolderID)) {
		if err := s.requireVerified(ctx, ownerID); err != nil {
			return nil, err
		}
	}
	l.ID = bson.NewObjectID()
	l.OwnerID = ownerID
	l.CreatedAt = time.Now()
	l.UpdatedAt = time.Now()
	if l.Tags == nil {
		l.Tags = []string{}
	}
	if l.Ingredients == nil {
		l.Ingredients = []string{}
	}
	// Default to private if visibility is not set
	if l.Visibility == "" {
		l.Visibility = "private"
	}
	if _, err := s.col.InsertOne(ctx, l); err != nil {
		return nil, err
	}
	s.seeTags(ctx, ownerID, l)
	s.notifyPublic(l.ID, l.Visibility == "public")
	// Image d'Instagram, Facebook, TikTok : copiée avant qu'elle n'expire
	if ExpiringImage(l.ImageURL) {
		_, _ = s.col.UpdateOne(ctx, bson.M{"_id": l.ID}, bson.M{"$set": bson.M{"image_expiring": true}})
		s.mirrorSoon(l.ID, ownerID, l.ImageURL, l.URL)
	}
	return l, nil
}

func (s *Service) Get(ctx context.Context, linkID, userID string) (*Link, error) {
	id, err := bson.ObjectIDFromHex(linkID)
	if err != nil {
		return nil, ErrNotFound
	}
	var l Link
	if err := s.col.FindOne(ctx, bson.M{"_id": id}).Decode(&l); err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	if !s.canAccessLink(ctx, &l, userID) {
		return nil, ErrNotFound
	}
	return &l, nil
}

func (s *Service) List(ctx context.Context, ownerID, folderID string) ([]*Link, error) {
	if folderID != "" {
		// Si un dossier est spécifié, retourner ses liens seulement si l'utilisateur y a accès
		member, publicOwner := s.folderAccess(ctx, folderID, ownerID)
		switch {
		case member:
			return s.listByFolder(ctx, bson.M{"folder_id": folderID})
		case publicOwner != "":
			// Visiteur d'un dossier public : idées du propriétaire, et celles
			// que leur auteur a lui-même publiées
			return s.listByFolder(ctx, PublicFolderFilter(folderID, publicOwner))
		default:
			return nil, ErrNotFound
		}
	}
	// Sinon, retourner les liens propres + ceux des dossiers partagés
	folderIDs, err := s.accessibleFolderIDs(ctx, ownerID)
	if err != nil {
		return nil, err
	}

	// Construire le filtre : toujours inclure les liens propres
	// N'ajouter le filtre folder_id que si l'utilisateur a des dossiers accessibles
	conditions := bson.A{
		// Ses idées et celles de sa tribu
		bson.M{"owner_id": bson.M{"$in": s.peerIDs(ctx, ownerID)}},
	}
	if len(folderIDs) > 0 {
		conditions = append(conditions, bson.M{"folder_id": bson.M{"$in": folderIDs}})
	}
	filter := bson.M{"$or": conditions}

	cursor, err := s.col.Find(ctx, filter)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)
	var links []*Link
	if err := cursor.All(ctx, &links); err != nil {
		return nil, err
	}
	// Toujours retourner un slice vide plutôt que nil
	if links == nil {
		links = []*Link{}
	}
	return links, nil
}

// PublicFolderFilter sélectionne les idées d'un dossier visibles hors de ses
// membres (dossier public, lien de partage) : celles de son propriétaire et
// celles que leur auteur a rendues publiques.
func PublicFolderFilter(folderID, folderOwnerID string) bson.M {
	return bson.M{"folder_id": folderID, "hidden": bson.M{"$ne": true}, "$or": bson.A{
		bson.M{"owner_id": folderOwnerID},
		bson.M{"visibility": "public"},
	}}
}

func (s *Service) listByFolder(ctx context.Context, filter bson.M) ([]*Link, error) {
	cursor, err := s.col.Find(ctx, filter)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)
	var links []*Link
	if err := cursor.All(ctx, &links); err != nil {
		return nil, err
	}
	if links == nil {
		links = []*Link{}
	}
	return links, nil
}

func (s *Service) Update(ctx context.Context, linkID, userID string, l *Link) (*Link, error) {
	id, err := bson.ObjectIDFromHex(linkID)
	if err != nil {
		return nil, ErrNotFound
	}

	if err := l.sanitize(); err != nil {
		return nil, err
	}

	// Charger le lien existant
	var existing Link
	if err := s.col.FindOne(ctx, bson.M{"_id": id}).Decode(&existing); err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, ErrNotFound
		}
		return nil, err
	}

	// Vérifier : auteur, membre de sa tribu, OU éditeur du dossier
	isPeer := s.isPeer(ctx, userID, existing.OwnerID)
	if !isPeer && !s.canEditFolder(ctx, existing.FolderID, userID) {
		return nil, ErrForbidden
	}
	// Changer une idée de dossier est réservé à son auteur et à sa tribu, et
	// seul l'auteur peut la mettre dans un dossier public (ce serait la publier
	// à sa place). Il faut aussi le droit d'écrire dans le dossier de destination.
	if l.FolderID != existing.FolderID {
		if !isPeer || (existing.OwnerID != userID && l.FolderID != "" && s.folderIsPublic(ctx, l.FolderID)) {
			return nil, ErrForbidden
		}
		if l.FolderID != "" && !s.canEditFolder(ctx, l.FolderID, userID) {
			return nil, ErrForbidden
		}
	}
	// Seul l'auteur choisit si son lien est publié dans la communauté
	if existing.OwnerID != userID {
		l.Visibility = existing.Visibility
	}
	if l.Visibility == "" {
		l.Visibility = existing.Visibility
	}
	// La publier, ou la ranger dans un dossier public, exige une adresse confirmée
	publishes := l.Visibility == "public" && existing.Visibility != "public"
	intoPublicFolder := l.FolderID != existing.FolderID && l.FolderID != "" && s.folderIsPublic(ctx, l.FolderID)
	// Retirée par la modération : elle ne peut plus être republiée
	if existing.Hidden && (publishes || intoPublicFolder) {
		return nil, ErrHidden
	}
	if publishes || intoPublicFolder {
		if err := s.requireVerified(ctx, userID); err != nil {
			return nil, err
		}
	}

	// Un client qui ne connaît pas encore la copie de l'image renvoie l'adresse
	// d'origine : on garde la copie
	if l.ImageURL != "" && l.ImageURL == existing.ImageSource {
		l.ImageURL = existing.ImageURL
	}
	l.UpdatedAt = time.Now()
	update := bson.M{"$set": bson.M{
		"folder_id": l.FolderID, "title": l.Title, "url": l.URL,
		"description": l.Description, "category": l.Category,
		"tags": l.Tags, "age_range": l.AgeRange, "location": l.Location,
		"price": l.Price, "image_url": l.ImageURL, "event_date": l.EventDate,
		"reminder_enabled": l.ReminderEnabled, "rating": l.Rating,
		"ingredients": l.Ingredients, "visibility": l.Visibility, "updated_at": l.UpdatedAt,
	}}
	// 0 : client qui ne connaît pas le champ, on garde la valeur enregistrée
	if l.Servings > 0 {
		update["$set"].(bson.M)["servings"] = l.Servings
	}
	// Nouvelle image : marquée à copier si elle expire, adresse d'origine oubliée
	if l.ImageURL != existing.ImageURL {
		set, unset := imageFields(l.ImageURL)
		for k, v := range set {
			update["$set"].(bson.M)[k] = v
		}
		update["$unset"] = unset
	}
	if _, err := s.col.UpdateOne(ctx, bson.M{"_id": id}, update); err != nil {
		return nil, err
	}
	l.ID = id
	s.seeTags(ctx, userID, l)
	// Idée sans image dont l'adresse change (ou dont l'image est retirée) :
	// on cherche aussitôt l'image de la page, en arrière-plan
	if l.ImageURL == "" && l.URL != "" && (l.URL != existing.URL || existing.ImageURL != "") {
		s.backfillSoon(id, l.URL)
	}
	if l.ImageURL != existing.ImageURL && ExpiringImage(l.ImageURL) {
		s.mirrorSoon(id, existing.OwnerID, l.ImageURL, l.URL)
	}
	// Publiée, modifiée en restant publique, ou rendue privée : la page publique change
	s.notifyPublic(id, l.Visibility == "public" || existing.Visibility == "public")
	return s.Get(ctx, linkID, userID)
}

func (s *Service) Delete(ctx context.Context, linkID, userID string) error {
	id, err := bson.ObjectIDFromHex(linkID)
	if err != nil {
		return ErrNotFound
	}

	var existing Link
	if err := s.col.FindOne(ctx, bson.M{"_id": id}).Decode(&existing); err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return ErrNotFound
		}
		return err
	}

	if !s.isPeer(ctx, userID, existing.OwnerID) && !s.canEditFolder(ctx, existing.FolderID, userID) {
		return ErrForbidden
	}

	// Ses « j'aime », ses commentaires et ses souvenirs partent avec elle (pas d'orphelins en base)
	for _, c := range []*mongo.Collection{s.linkLikeCol, s.col.Database().Collection("comments"), s.col.Database().Collection("gift_reservations"), s.dones()} {
		if _, err := c.DeleteMany(ctx, bson.M{"link_id": linkID}); err != nil {
			return err
		}
	}
	if _, err = s.col.DeleteOne(ctx, bson.M{"_id": id}); err != nil {
		return err
	}
	s.notifyPublic(id, existing.Visibility == "public")
	return nil
}

// LikeLink ajoute un like à un lien
func (s *Service) LikeLink(ctx context.Context, linkID, userID string) (int32, error) {
	// Vérifier que le lien existe
	id, err := bson.ObjectIDFromHex(linkID)
	if err != nil {
		return 0, ErrNotFound
	}
	var l Link
	if err := s.col.FindOne(ctx, bson.M{"_id": id}).Decode(&l); err != nil || !s.canAccessLink(ctx, &l, userID) {
		return 0, ErrNotFound
	}

	// Ajouter le like s'il n'existe pas déjà (un double appui ne crée pas de doublon :
	// l'index unique (link_id, user_id) et l'upsert rendent l'opération idempotente)
	if _, err := s.linkLikeCol.UpdateOne(ctx,
		bson.M{"link_id": linkID, "user_id": userID},
		bson.M{"$setOnInsert": bson.M{"_id": bson.NewObjectID(), "created_at": time.Now()}},
		options.UpdateOne().SetUpsert(true),
	); err != nil {
		return 0, err
	}

	return s.GetLikeCount(ctx, linkID)
}

// UnlikeLink retire un like d'un lien
func (s *Service) UnlikeLink(ctx context.Context, linkID, userID string) (int32, error) {
	// Supprimer le like
	_, err := s.linkLikeCol.DeleteOne(ctx, bson.M{"link_id": linkID, "user_id": userID})
	if err != nil {
		return 0, err
	}
	return s.GetLikeCount(ctx, linkID)
}

// GetLikeCount retourne le nombre de likes d'un lien
func (s *Service) GetLikeCount(ctx context.Context, linkID string) (int32, error) {
	count, err := s.linkLikeCol.CountDocuments(ctx, bson.M{"link_id": linkID})
	if err != nil {
		return 0, err
	}
	return int32(count), nil
}

// likedListLimit borne la liste « J'aime » d'un compte.
const likedListLimit = 300

// ListLiked retourne les idées aimées par le compte, la plus récemment aimée
// d'abord, sans celles qu'il ne peut plus voir (redevenues privées). Le contrôle
// d'accès n'interroge la base que pour les idées ni publiques ni de la tribu.
func (s *Service) ListLiked(ctx context.Context, userID string) ([]*Link, error) {
	opts := options.Find().SetSort(bson.D{{Key: "created_at", Value: -1}}).
		SetLimit(likedListLimit).SetProjection(bson.M{"link_id": 1})
	cur, err := s.linkLikeCol.Find(ctx, bson.M{"user_id": userID}, opts)
	if err != nil {
		return nil, err
	}
	var likes []struct {
		LinkID string `bson:"link_id"`
	}
	if err := cur.All(ctx, &likes); err != nil {
		return nil, err
	}
	ids := make([]bson.ObjectID, 0, len(likes))
	for _, l := range likes {
		if id, err := bson.ObjectIDFromHex(l.LinkID); err == nil {
			ids = append(ids, id)
		}
	}
	links := []*Link{}
	if len(ids) == 0 {
		return links, nil
	}
	cursor, err := s.col.Find(ctx, bson.M{"_id": bson.M{"$in": ids}})
	if err != nil {
		return nil, err
	}
	var found []*Link
	if err := cursor.All(ctx, &found); err != nil {
		return nil, err
	}
	byID := make(map[bson.ObjectID]*Link, len(found))
	for _, l := range found {
		byID[l.ID] = l
	}
	peers := map[string]bool{userID: true}
	for _, p := range s.peerIDs(ctx, userID) {
		peers[p] = true
	}
	orphans := bson.A{}
	for _, id := range ids {
		l := byID[id]
		if l == nil {
			orphans = append(orphans, id.Hex())
		} else if l.Visibility == "public" || peers[l.OwnerID] || s.canAccessLink(ctx, l, userID) {
			links = append(links, l)
		}
	}
	// J'aime d'une idée supprimée avant leur nettoyage : ils prendraient une place de la liste
	if len(orphans) > 0 {
		if _, err := s.linkLikeCol.DeleteMany(ctx, bson.M{"user_id": userID, "link_id": bson.M{"$in": orphans}}); err != nil {
			log.Printf("link: clean orphan likes: %v", err)
		}
	}
	return links, nil
}

// MigrateFavorites transforme chaque favori en J'aime de l'auteur de l'idée.
// Une idée reprise est marquée, sinon relancer la reprise annulerait le retrait
// d'un J'aime. Le champ favorite reste pour les anciennes versions de l'app.
func (s *Service) MigrateFavorites(ctx context.Context) (int, error) {
	filter := bson.M{"favorite": true, "favorite_migrated": bson.M{"$ne": true}}
	cur, err := s.col.Find(ctx, filter, options.Find().SetProjection(bson.M{"owner_id": 1, "updated_at": 1}))
	if err != nil {
		return 0, err
	}
	var rows []struct {
		ID        bson.ObjectID `bson:"_id"`
		OwnerID   string        `bson:"owner_id"`
		UpdatedAt time.Time     `bson:"updated_at"`
	}
	if err := cur.All(ctx, &rows); err != nil {
		return 0, err
	}
	for _, r := range rows {
		if _, err := s.linkLikeCol.UpdateOne(ctx,
			bson.M{"link_id": r.ID.Hex(), "user_id": r.OwnerID},
			// Date de l'idée : un favori ancien ne passe pas devant les vrais J'aime récents
			bson.M{"$setOnInsert": bson.M{"_id": bson.NewObjectID(), "created_at": r.UpdatedAt}},
			options.UpdateOne().SetUpsert(true),
		); err != nil {
			return 0, err
		}
		if _, err := s.col.UpdateOne(ctx, bson.M{"_id": r.ID}, bson.M{"$set": bson.M{"favorite_migrated": true}}); err != nil {
			return 0, err
		}
	}
	return len(rows), nil
}

// ToggleFavorite bascule le statut favori d'un lien
func (s *Service) ToggleFavorite(ctx context.Context, linkID, ownerID string) (bool, error) {
	id, err := bson.ObjectIDFromHex(linkID)
	if err != nil {
		return false, err
	}

	// Récupérer le lien actuel
	var link Link
	// Les favoris sont ceux de la tribu
	err = s.col.FindOne(ctx, bson.M{"_id": id, "owner_id": bson.M{"$in": s.peerIDs(ctx, ownerID)}}).Decode(&link)
	if err != nil {
		return false, err
	}

	// Inverser le statut favori
	newFavorite := !link.Favorite
	_, err = s.col.UpdateOne(
		ctx,
		bson.M{"_id": id},
		// Une ancienne version de l'app peut encore ajouter un favori : il sera repris
		bson.M{"$set": bson.M{"favorite": newFavorite, "updated_at": time.Now()}, "$unset": bson.M{"favorite_migrated": ""}},
	)
	if err != nil {
		return false, err
	}

	return newFavorite, nil
}

// ListCommunity retourne les idées publiées (visibility="public"), d'une catégorie ou de toutes
func (s *Service) ListCommunity(ctx context.Context, category string, limit int32, tagFilter ...string) ([]*Link, error) {
	if limit <= 0 {
		limit = 6
	}
	if limit > 100 {
		limit = 100
	}

	filter := bson.M{"visibility": "public"}
	if category != "" {
		filter["category"] = category
		// Tags de départ seulement : les autres sont propres à chaque tribu
		var keys []string
		for _, t := range tagFilter {
			if k := tags.Key(t); tags.IsStarter(category, k) && !slices.Contains(keys, k) {
				keys = append(keys, k)
			}
		}
		if len(keys) > 0 {
			filter["tags"] = bson.M{"$all": keys}
		}
	}

	// Les plus récemment modifiées d'abord : au-delà de la limite, ce sont les
	// plus anciennes qui sortent (l'ordre affiché est choisi par les clients)
	opts := options.Find().SetSort(bson.D{{Key: "updated_at", Value: -1}}).SetLimit(int64(limit))
	linkCursor, err := s.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer linkCursor.Close(ctx)

	var links []*Link
	if err := linkCursor.All(ctx, &links); err != nil {
		return nil, err
	}
	if links == nil {
		links = []*Link{}
	}
	return links, nil
}

// ListNew retourne les derniers liens publics, triés par date de création décroissante
func (s *Service) ListNew(ctx context.Context, limit int32) ([]*Link, error) {
	if limit <= 0 {
		limit = 10
	}
	if limit > 50 {
		limit = 50
	}

	opts := options.Find().SetSort(bson.D{{Key: "created_at", Value: -1}}).SetLimit(int64(limit))
	filter := bson.M{"visibility": "public"}

	cursor, err := s.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var links []*Link
	if err := cursor.All(ctx, &links); err != nil {
		return nil, err
	}
	if links == nil {
		links = []*Link{}
	}
	return links, nil
}

// OwnerInfo contient les informations publiques d'un auteur.
type OwnerInfo struct {
	DisplayName string
	IsAdmin     bool
}

// Stats regroupe les données d'affichage (likes, auteur) d'un lot de liens,
// chargées en trois requêtes quel que soit le nombre de liens.
type Stats struct {
	LikeCount map[string]int32
	LikedByMe map[string]bool
	Owners    map[string]OwnerInfo
	// Dossiers publics du lot et leur propriétaire : leurs idées à lui sont
	// visibles de tous (même règle que PublicFolderFilter)
	PublicFolders map[string]string
	// Liste de cadeaux : statut de chaque cadeau vu par le lecteur
	// (reserved, bought, mine, mine_bought) ; personne ne voit qui offre quoi
	Gifts map[string]string
	// « C'est fait » : état des idées dont le lecteur est membre (DoneVisible),
	// et nombre de tribus qui ont fait une idée publique (à partir de 5)
	Done         map[string]DoneInfo
	DoneVisible  map[string]bool
	DoneFamilies map[string]int32
}

// LoadStats charge likes, "aimé par moi" et auteurs pour une liste de liens.
func (s *Service) LoadStats(ctx context.Context, links []*Link, userID string) *Stats {
	st := &Stats{
		LikeCount:     map[string]int32{},
		LikedByMe:     map[string]bool{},
		Owners:        map[string]OwnerInfo{},
		PublicFolders: map[string]string{},
		Gifts:         map[string]string{},
		Done:          map[string]DoneInfo{},
		DoneVisible:   map[string]bool{},
		DoneFamilies:  map[string]int32{},
	}
	if len(links) == 0 {
		return st
	}
	ids := make([]string, 0, len(links))
	ownerSet := map[bson.ObjectID]struct{}{}
	folderSet := map[bson.ObjectID]struct{}{}
	for _, l := range links {
		ids = append(ids, l.ID.Hex())
		if fid, err := bson.ObjectIDFromHex(l.FolderID); err == nil {
			folderSet[fid] = struct{}{}
		}
		if oid, err := bson.ObjectIDFromHex(l.OwnerID); err == nil {
			ownerSet[oid] = struct{}{}
		}
	}

	pipeline := mongo.Pipeline{
		{{Key: "$match", Value: bson.M{"link_id": bson.M{"$in": ids}}}},
		{{Key: "$group", Value: bson.M{"_id": "$link_id", "n": bson.M{"$sum": 1}}}},
	}
	if cur, err := s.linkLikeCol.Aggregate(ctx, pipeline); err == nil {
		var rows []struct {
			ID string `bson:"_id"`
			N  int32  `bson:"n"`
		}
		if cur.All(ctx, &rows) == nil {
			for _, r := range rows {
				st.LikeCount[r.ID] = r.N
			}
		}
	}

	if userID != "" {
		filter := bson.M{"link_id": bson.M{"$in": ids}, "user_id": userID}
		if cur, err := s.linkLikeCol.Find(ctx, filter, options.Find().SetProjection(bson.M{"link_id": 1})); err == nil {
			var rows []struct {
				LinkID string `bson:"link_id"`
			}
			if cur.All(ctx, &rows) == nil {
				for _, r := range rows {
					st.LikedByMe[r.LinkID] = true
				}
			}
		}
	}

	oids := make([]bson.ObjectID, 0, len(ownerSet))
	for oid := range ownerSet {
		oids = append(oids, oid)
	}
	proj := options.Find().SetProjection(bson.M{"display_name": 1, "is_admin": 1})
	if cur, err := s.userCol.Find(ctx, bson.M{"_id": bson.M{"$in": oids}}, proj); err == nil {
		var rows []struct {
			ID          bson.ObjectID `bson:"_id"`
			DisplayName string        `bson:"display_name"`
			IsAdmin     bool          `bson:"is_admin"`
		}
		if cur.All(ctx, &rows) == nil {
			for _, r := range rows {
				st.Owners[r.ID.Hex()] = OwnerInfo{DisplayName: r.DisplayName, IsAdmin: r.IsAdmin}
			}
		}
	}

	fids := make([]bson.ObjectID, 0, len(folderSet))
	for fid := range folderSet {
		fids = append(fids, fid)
	}
	if len(fids) > 0 {
		filter := bson.M{"_id": bson.M{"$in": fids}, "visibility": "public"}
		if cur, err := s.folderCol.Find(ctx, filter, options.Find().SetProjection(bson.M{"owner_id": 1})); err == nil {
			var rows []struct {
				ID      bson.ObjectID `bson:"_id"`
				OwnerID string        `bson:"owner_id"`
			}
			if cur.All(ctx, &rows) == nil {
				for _, r := range rows {
					st.PublicFolders[r.ID.Hex()] = r.OwnerID
				}
			}
		}
	}
	s.loadGifts(ctx, links, ids, userID, st)
	s.loadDones(ctx, links, ids, userID, st)
	return st
}

// loadGifts : statut des cadeaux réservés, tant que l'idée est dans le dossier
// réservé et que le dossier reste une liste de cadeaux. Une idée Cadeau d'une
// liste déjà marquée « C'est fait » par la tribu compte comme offerte.
func (s *Service) loadGifts(ctx context.Context, links []*Link, ids []string, viewerID string, st *Stats) {
	cur, err := s.col.Database().Collection("gift_reservations").Find(ctx, bson.M{"link_id": bson.M{"$in": ids}},
		options.Find().SetProjection(bson.M{"link_id": 1, "folder_id": 1, "owner_id": 1, "status": 1, "user_id": 1, "expires_at": 1, "family": 1}))
	if err != nil {
		return
	}
	var rows []struct {
		LinkID    string     `bson:"link_id"`
		FolderID  string     `bson:"folder_id"`
		OwnerID   string     `bson:"owner_id"` // propriétaire de la liste
		Status    string     `bson:"status"`
		UserID    string     `bson:"user_id"`
		ExpiresAt *time.Time `bson:"expires_at"`
		Family    bool       `bson:"family"` // « On l'a acheté », posé par la tribu de la liste
	}
	if cur.All(ctx, &rows) != nil {
		return
	}
	folderOf := make(map[string]string, len(links))
	fids := bson.A{}
	for _, l := range links {
		folderOf[l.ID.Hex()] = l.FolderID
		if l.Category != giftCategory {
			continue
		}
		if fid, err := bson.ObjectIDFromHex(l.FolderID); err == nil {
			fids = append(fids, fid)
		}
	}
	for _, r := range rows {
		if fid, err := bson.ObjectIDFromHex(r.FolderID); err == nil {
			fids = append(fids, fid)
		}
	}
	if len(fids) == 0 {
		return
	}
	lists := map[string]bool{}
	if cur, err := s.folderCol.Find(ctx, bson.M{"_id": bson.M{"$in": fids}, "gift_reservations": true}, options.Find().SetProjection(bson.M{"_id": 1})); err == nil {
		var fs []struct {
			ID bson.ObjectID `bson:"_id"`
		}
		if cur.All(ctx, &fs) == nil {
			for _, f := range fs {
				lists[f.ID.Hex()] = true
			}
		}
	}
	if len(lists) == 0 {
		return
	}
	listed := []string{}
	for _, l := range links {
		if l.Category == giftCategory && lists[l.FolderID] {
			listed = append(listed, l.ID.Hex())
		}
	}
	if len(listed) > 0 {
		if cur, err := s.dones().Find(ctx, bson.M{"link_id": bson.M{"$in": listed}}, options.Find().SetProjection(bson.M{"_id": 0, "link_id": 1})); err == nil {
			var done []struct {
				LinkID string `bson:"link_id"`
			}
			if cur.All(ctx, &done) == nil {
				for _, d := range done {
					st.Gifts[d.LinkID] = "bought"
				}
			}
		}
	}
	for _, r := range rows {
		if folderOf[r.LinkID] != r.FolderID || !lists[r.FolderID] {
			continue
		}
		if r.Status == "pending" && r.ExpiresAt != nil && r.ExpiresAt.Before(time.Now()) {
			continue
		}
		mine := viewerID != "" && r.UserID == viewerID
		switch {
		case r.Family && s.isPeer(ctx, viewerID, r.OwnerID):
			st.Gifts[r.LinkID] = "ours"
		case r.Family:
			st.Gifts[r.LinkID] = "bought"
		case r.Status == "bought" && mine:
			st.Gifts[r.LinkID] = "mine_bought"
		case r.Status == "bought":
			st.Gifts[r.LinkID] = "bought"
		case mine:
			st.Gifts[r.LinkID] = "mine"
		default:
			st.Gifts[r.LinkID] = "reserved"
		}
	}
}

// ListPublished retourne les idées publiées par leur auteur, les plus
// récemment modifiées d'abord (plan du site, pages publiques). Sans filtre de
// catégorie si category est vide.
func (s *Service) ListPublished(ctx context.Context, category string, limit int64) ([]*Link, error) {
	filter := bson.M{"visibility": "public"}
	if category != "" {
		filter["category"] = category
	}
	opts := options.Find().SetSort(bson.D{{Key: "updated_at", Value: -1}}).SetLimit(limit)
	cursor, err := s.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)
	links := []*Link{}
	return links, cursor.All(ctx, &links)
}
