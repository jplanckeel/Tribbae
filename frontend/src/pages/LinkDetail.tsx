import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import { Link as RouterLink, useLocation, useNavigate, useParams } from "react-router";
import { LikeHeart } from "../components/cards";
import { useComposer } from "../components/Composer";
import { useFeedback } from "../components/feedback";
import { FolderGlyph } from "../components/FolderCover";
import Icon, { type IconName } from "../components/Icon";
import ImageViewer from "../components/ImageViewer";
import { TipiMark } from "../components/Logo";
import Sheet from "../components/Sheet";
import { IdeaTags, IdeaTagsSheet } from "../components/Tags";
import { Avatar, Button, EmptyState, MenuItem, PageSpinner, Spinner, Toggle } from "../components/ui";
import * as api from "../lib/api";
import { AVATAR_COLORS, categoryMeta, folderColor } from "../lib/categories";
import { useMyData } from "../lib/data";
import { likeFeedback } from "../lib/feedback";
import { eventDateMs, formatShortDate, formatTime, hostname, mapsUrl, safeHref, safeImage } from "../lib/format";
import { canEditFolder, copyInput, toInput } from "../lib/links";
import { ideaSeoDescription, ideaSeoTitle } from "../lib/seo";
import { useSession } from "../lib/session";
import { changeShopping, useShopping } from "../lib/shoppingStore";
import { createdViaLabel } from "../lib/oauth";
import { shareOrCopy } from "../lib/share";
import type { Comment, Link } from "../lib/types";
import { neighbors, swipeDirection, type IdeaSequence } from "../lib/ideaSequence";
import { pushLink, setMotion, useIdeaMorphTarget, type Motion } from "../lib/transitions";
import { useAsync } from "../lib/useAsync";
import { ideaAudience } from "../lib/visibility";
import Seo from "../components/Seo";
import ReportSheet from "../components/ReportSheet";
import type { ReportTarget } from "../lib/moderation";
import GiftPanel from "../components/GiftPanel";
import { DonePill, DoneStamp, MemoryCard, useDone, useDoneChange } from "../components/Done";
import { doneStamp, doneWords, familiesLabel, isDone } from "../lib/done";
import VisibilityBadge from "../components/VisibilityBadge";

export default function LinkDetail() {
  const { id = "" } = useParams();
  const { links } = useMyData();
  const state = useLocation().state as { preview?: Link } | null;
  const res = useAsync(async () => {
    const l = await api.links.get(id);
    // Comme sur Android : un cadeau réservé garde le statut de la liste d'où l'on
    // vient (nos idées, un dossier) ; ouvert depuis Explorer, il n'en a pas
    const from = links.find((m) => m.id === id) ?? (state?.preview?.id === id ? state.preview : undefined);
    return from ? { ...l, giftStatus: from.giftStatus } : l;
  }, [id]);
  // Idée déjà connue (cache, carte d'origine) : affichée tout de suite pendant le
  // chargement, pour que la carte puisse devenir la fiche sans écran d'attente
  const known = links.find((l) => l.id === id) ?? (state?.preview?.id === id ? state.preview : undefined);
  if (res.loading) return known ? <Detail link={known} onChange={() => {}} /> : <PageSpinner />;
  if (res.error || !res.data) {
    return (
      <div className="mx-auto max-w-md px-5 pt-16">
        <EmptyState
          icon="tipi"
          title="Idée introuvable"
          text={res.error?.message ?? "Elle a peut-être été supprimée ou n'est pas partagée avec vous."}
          action={<RouterLink to="/explorer" className="font-bold text-terracotta">Explorer les idées</RouterLink>}
        />
      </div>
    );
  }
  return <Detail link={res.data} onChange={(l) => res.setData(l)} />;
}

function Detail({ link, onChange }: { link: Link; onChange: (l: Link) => void }) {
  const morph = useIdeaMorphTarget(link.id);
  const swipe = useIdeaSwipe(link.id);
  const session = useSession();
  const navigate = useNavigate();
  const { editLink } = useComposer();
  const { folders, upsertLink, removeLink, peers, isTribePeer, links: myLinks } = useMyData();
  const { toast, confirm } = useFeedback();
  const [menuOpen, setMenuOpen] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(false);
  // Image en plein écran (montée seulement quand elle est ouverte)
  const [zoomed, setZoomed] = useState(false);
  // Signalement en cours : l'idée, son auteur ou un commentaire
  const [reporting, setReporting] = useState<{ type: ReportTarget; id: string }>();
  const [liked, setLiked] = useState(!!link.likedByMe);
  const [likes, setLikes] = useState(link.likeCount ?? 0);
  // La fiche s'ouvre sur la version en cache : celle du serveur corrige le cœur en arrivant
  const serverLike = `${!!link.likedByMe}/${link.likeCount ?? 0}`;
  const [lastLike, setLastLike] = useState(serverLike);
  if (serverLike !== lastLike) {
    setLastLike(serverLike);
    setLiked(!!link.likedByMe);
    setLikes(link.likeCount ?? 0);
  }
  // Adresse de l'image qui n'a pas chargé : une nouvelle image l'efface d'elle-même
  const [brokenSrc, setBrokenSrc] = useState<string>();
  const [saving, setSaving] = useState(false);
  const commentsRef = useRef<HTMLElement>(null);

  const cat = categoryMeta(link.category);
  const isOwner = !!session && link.ownerId === session.userId;
  // Idée de l'utilisateur ou d'un membre de sa tribu : il la gère comme la sienne
  const ourIdea = isOwner || isTribePeer(link.ownerId);
  const folder = folders.find((f) => f.id === link.folderId);
  const canEdit = ourIdea || (!!folder && canEditFolder(folder, session?.userId, peers));
  const at = eventDateMs(link.eventDate);
  const href = safeHref(link.url);
  const img = safeImage(link.imageUrl);
  const imgBroken = !!img && brokenSrc === img;
  const comments = useAsync(() => api.comments.list(link.id), [link.id]);
  // « C'est fait » : marquée depuis la fiche, une vignette ou le toast « Annuler »
  const done = useDone();
  useDoneChange(link.id, onChange);
  const canMark = done.canMark(link);
  const made = done.canSee(link) && isDone(link);
  const families = familiesLabel(link.doneFamilies);

  const requireAuth = () => navigate(`/bienvenue?next=/links/${link.id}`);

  const apply = (l: Link) => {
    onChange(l);
    if (canEdit) upsertLink(l);
  };

  // Idée sans image, ou dont l'image ne charge plus : on cherche celle de la
  // page et on l'enregistre (une tentative par cas et par visite)
  const imageTries = useRef(new Set<string>());
  const findImage = useEffectEvent(async () => {
    const key = `${link.id}:${imgBroken ? link.imageUrl : ""}`;
    if (!link.url || imageTries.current.has(key)) return;
    imageTries.current.add(key);
    try {
      const p = await api.links.preview(link.url);
      const next = [...(p.images ?? []), p.image].find((u) => u && u !== link.imageUrl);
      if (!next) return;
      apply(await api.links.update(link.id, { ...toInput(link), imageUrl: next }));
    } catch {
      // Page injoignable : le serveur réessaiera de son côté
    }
  });
  useEffect(() => {
    if (canEdit && href && (!img || imgBroken)) void findImage();
  }, [link.id, img, imgBroken, canEdit, href]);

  const like = async () => {
    if (!session) return requireAuth();
    const next = !liked;
    if (next) likeFeedback();
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    try {
      const r = next ? await api.links.like(link.id) : await api.links.unlike(link.id);
      if (typeof r?.likeCount === "number") setLikes(r.likeCount);
    } catch {
      setLiked(!next);
      setLikes((n) => n + (next ? -1 : 1));
    }
  };

  const toggleReminder = async (v: boolean) => {
    const prev = link;
    apply({ ...link, reminderEnabled: v });
    try {
      apply(await api.links.update(link.id, { ...toInput(link), reminderEnabled: v }));
      toast(v ? "Rappel activé la veille" : "Rappel désactivé");
    } catch (e) {
      apply(prev);
      toast((e as Error).message, "error");
    }
  };

  const saveCopy = async () => {
    if (!session) return requireAuth();
    setSaving(true);
    try {
      const copy = await api.links.create(copyInput(link));
      upsertLink(copy);
      toast("Enregistrée dans vos idées");
      navigate(`/links/${copy.id}`);
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  // Bloquer l'auteur : ses idées et ses commentaires disparaissent pour moi
  const blockAuthor = async () => {
    setMenuOpen(false);
    const name = link.ownerDisplayName || "ce compte";
    const ok = await confirm({
      title: `Bloquer ${name}\u00a0?`,
      text: "Ses idées, ses dossiers publics et ses commentaires ne s'afficheront plus pour vous. Vous pourrez le débloquer dans les Réglages.",
      confirmLabel: "Bloquer",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.moderation.block(link.ownerId);
      toast(`${name} est bloqué`);
      navigate(-1);
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  const remove = async () => {
    setMenuOpen(false);
    if (!(await confirm({ title: "Supprimer cette idée ?", text: `« ${link.title} » sera définitivement supprimée.`, confirmLabel: "Supprimer", danger: true }))) return;
    try {
      await api.links.delete(link.id);
      removeLink(link.id);
      toast("Idée supprimée");
      navigate(-1);
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  const share = async () => {
    const r = await shareOrCopy(window.location.href, link.title);
    if (r === "copied") toast(link.visibility === "public" ? "Lien copié" : "Lien copié — visible par les membres du dossier");
  };

  const infos: { icon: IconName; label: string; value: string; href?: string }[] = [];
  if (at) infos.push({ icon: "calendar", label: "Quand", value: [formatShortDate(at), formatTime(at)].filter(Boolean).join(" · ") });
  if (link.ageRange) infos.push({ icon: "person", label: "Âge", value: link.ageRange });
  if (link.location?.trim()) infos.push({ icon: "pin", label: "Où", value: link.location.trim(), href: mapsUrl(link.location) });
  if (link.price) infos.push({ icon: "euro", label: "Prix", value: link.price });

  return (
    <article className="mx-auto max-w-3xl md:px-8 md:pt-8" onTouchStart={swipe.onTouchStart} onTouchEnd={swipe.onTouchEnd}>
      <Seo
        title={ideaSeoTitle(link)}
        description={ideaSeoDescription(link, cat)}
        path={`/links/${link.id}`}
      />
      {zoomed && img && !imgBroken && <ImageViewer src={img} alt={link.title} onClose={() => setZoomed(false)} />}

      {/* Visuel */}
      <div className={`relative h-[300px] overflow-hidden md:h-[360px] md:rounded-xl ${cat.bg}`} style={morph.visualStyle}>
        {img && !imgBroken ? (
          <button type="button" onClick={() => setZoomed(true)} aria-label="Agrandir l'image" className="absolute inset-0 cursor-zoom-in">
            <img src={img} alt="" referrerPolicy="no-referrer" onError={() => setBrokenSrc(img)} className="h-full w-full object-cover" />
          </button>
        ) : (
          <>
            <div aria-hidden="true" className="absolute -bottom-[120px] left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-soleil" />
            <span className="absolute bottom-6 left-1/2 -translate-x-1/2"><TipiMark size={140} /></span>
          </>
        )}
        <div className="vt-pop absolute inset-x-4 top-4 flex justify-between">
          <button
            type="button"
            onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))}
            aria-label="Retour"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/92 hover:bg-card"
          >
            <Icon name="chevronLeft" size={22} />
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={share} aria-label="Envoyer l'idée" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/92 hover:bg-card">
              <Icon name="share" size={21} />
            </button>
            {session && (
              <button type="button" onClick={() => setMenuOpen(true)} aria-label="Plus d'actions" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/92 hover:bg-card">
                <Icon name="dots" size={21} />
              </button>
            )}
          </div>
        </div>
        {made && <DoneStamp label={doneStamp(link)} className="pointer-events-none absolute right-5 bottom-11" />}
        {swipe.around && (
          <span className="vt-pop pointer-events-none absolute top-7 left-1/2 -translate-x-1/2 rounded-full bg-white/92 px-3 py-1 text-[13px] font-bold text-ecorce" aria-live="polite">
            {swipe.around.position} / {swipe.around.total}
          </span>
        )}
      </div>
      {swipe.around && <SequenceArrows around={swipe.around} onGo={swipe.go} />}

      {/* Contenu */}
      <div className="vt-rise relative -mt-7 flex flex-col gap-4 rounded-t-xl bg-sable px-5 pt-[22px] pb-32 md:px-0 md:pb-12">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-[13px] font-bold ${cat.bg} ${cat.ink}`}>{cat.label}</span>
          <span className="text-[13px] text-sec">
            {/* Toujours le nom du compte qui a ajouté l'idée, même au sein d'une tribu */}
            {link.ownerDisplayName ? `par ${link.ownerDisplayName}${isOwner ? " (vous)" : ""}` : isOwner ? "par vous" : ""}
            {folder ? <> · dossier <RouterLink to={`/dossiers/${folder.id}`} {...pushLink(link.id)} className="font-semibold text-ecorce underline-offset-2 hover:underline">{folder.name}</RouterLink></> : ""}
          </span>
          <VisibilityBadge audience={ideaAudience(link, folder, peers)} />
          {createdViaLabel(link.createdVia) && (
            <span className="flex items-center gap-1 text-xs text-sec"><Icon name="sparkles" size={14} />{createdViaLabel(link.createdVia)}</span>
          )}
        </div>
        {/* Liste de cadeaux : la famille de la liste voit l'état et dit « On l'a acheté », les autres proches peuvent l'offrir */}
        {link.category === "LINK_CATEGORY_CADEAU" && (folder?.giftReservations || !!link.giftStatus) && (
          <GiftPanel
            linkId={link.id}
            title={link.title}
            status={link.giftStatus ?? ""}
            canOffer={!!session && !!folder?.giftReservations && !isTribePeer(folder.ownerId)}
            family={!!session && !!folder?.giftReservations && isTribePeer(folder.ownerId)}
            onStatus={(giftStatus) => apply({ ...link, giftStatus })}
          />
        )}
        {link.hidden && (
          <p role="note" className="flex items-start gap-2 rounded-medium bg-card px-4 py-3 text-sm text-sec">
            <Icon name="flag" size={16} className="mt-0.5 shrink-0" />
            Idée retirée par la modération : elle reste dans vos idées et celles de votre tribu, mais ne peut plus être publiée.
          </p>
        )}

        <h1 className="self-start font-display text-[28px] leading-[1.1] font-extrabold tracking-[-0.6px] md:text-[36px]" style={morph.titleStyle}>{link.title}</h1>

        {made && <DonePill link={link} />}
        {families && (
          <span className="flex items-center gap-1.5 self-start rounded-full bg-done-bg px-3 py-1.5 text-[13px] font-bold text-done">
            <Icon name="check" size={14} />{families}
          </span>
        )}
        {made && <MemoryCard link={link} />}

        {!ourIdea && link.ownerId && session && <FollowAuthor userId={link.ownerId} name={link.ownerDisplayName} />}

        {infos.length > 0 && (
          <dl className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
            {infos.map((i) => (
              // Toute la case ouvre la carte ; le contour de focus est porté par la case (le texte est tronqué)
              <div key={i.label} className={`flex items-center gap-2.5 rounded-2xl bg-card p-3 ${i.href ? "relative outline-offset-2 focus-within:outline-2 focus-within:outline-ecorce" : ""}`}>
                <Icon name={i.icon} size={20} className={cat.ic} />
                <div className="flex min-w-0 flex-col">
                  <dt className="text-xs text-sec">{i.label}</dt>
                  <dd className={`truncate text-sm font-bold ${i.href ? "text-link" : ""}`} title={i.value}>
                    {i.href ? (
                      <a href={i.href} target="_blank" rel="noopener noreferrer" aria-label={`Ouvrir « ${i.value} » dans Google Maps`} className="underline-offset-2 outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] hover:underline">
                        {i.value}
                      </a>
                    ) : i.value}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        )}

        {at && canEdit && (
          <label className="flex items-center gap-3 rounded-2xl bg-soleil px-3.5 py-3">
            <Icon name="bell" size={20} />
            <span className="flex flex-1 flex-col"><span className="text-sm font-semibold">Me le rappeler la veille</span><span className="text-xs">Notification sur l'app Android de votre compte</span></span>
            <Toggle label="Rappel la veille" checked={!!link.reminderEnabled} onChange={toggleReminder} />
          </label>
        )}

        {(link.rating ?? 0) > 0 && (
          <div className="flex items-center gap-1 text-braise" aria-label={`Note : ${link.rating} sur 5`}>
            {[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" size={20} filled={(link.rating ?? 0) >= n} />)}
          </div>
        )}

        {link.description && <p className="text-[15px] leading-relaxed whitespace-pre-line text-ecorce-2">{link.description}</p>}

        {folder && (
          <RouterLink to={`/dossiers/${folder.id}`} {...pushLink(link.id)} className="flex items-center gap-3 rounded-[18px] bg-card px-3.5 py-3 transition-transform active:scale-[0.97]">
            <span className="flex h-10 w-10 items-center justify-center rounded-[13px]" style={{ background: folderColor(folder.color).bg, color: folderColor(folder.color).solid }}>
              <FolderGlyph icon={folder.icon} size={20} />
            </span>
            <span className="flex flex-1 flex-col">
              <span className="text-xs text-sec">Rangée dans</span>
              <span className="text-[15px] font-bold">{folder.name}</span>
            </span>
            <Icon name="chevronRight" size={20} className="text-muted" />
          </RouterLink>
        )}

        {!!link.ingredients?.length && (
          <section className="flex flex-col gap-2.5 rounded-large bg-card p-4">
            <h2 className="flex items-center gap-2 text-lg font-bold"><Icon name="cart" size={20} className="text-recette-ic" />Ingrédients</h2>
            <ul className="flex flex-col gap-1.5">
              {link.ingredients.map((ing, i) => (
                <li key={i} className="flex items-start gap-2.5 text-[15px] text-ecorce-2">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-recette-ic" />
                  {ing}
                </li>
              ))}
            </ul>
            {/* Le menu des courses ne reprend que nos recettes (celles de la tribu et du cercle comprises) */}
            {myLinks.some((l) => l.id === link.id) && <MenuButton link={link} />}
          </section>
        )}

        <IdeaTags link={link} linked={canEdit} onEdit={canEdit ? () => setTagsOpen(true) : undefined} />
        {tagsOpen && <IdeaTagsSheet link={link} onClose={() => setTagsOpen(false)} onSaved={apply} />}

        {href && <span className="text-xs text-muted">Source : {hostname(href)}</span>}

        <section ref={commentsRef} id="commentaires" className="mt-2 flex scroll-mt-6 flex-col gap-3">
          <h2 className="text-xl font-bold">Commentaires{comments.data?.length ? ` (${comments.data.length})` : ""}</h2>
          <Comments
            linkId={link.id}
            list={comments.data ?? []}
            loading={comments.loading}
            onChange={(c) => comments.setData(c)}
            canModerate={ourIdea}
            onRequireAuth={requireAuth}
            onReport={(id) => setReporting({ type: "comment", id })}
          />
        </section>
      </div>

      {/* Barre d'actions */}
      <div className="vt-cta fixed inset-x-0 bottom-0 z-40 border-t border-line bg-sable/95 px-5 pt-3.5 pb-[max(26px,env(safe-area-inset-bottom))] backdrop-blur-md md:sticky md:mt-0 md:rounded-t-xl md:px-0 md:pb-4">
        <div className="mx-auto flex max-w-3xl gap-2.5">
          <button
            type="button"
            onClick={like}
            aria-pressed={liked}
            aria-label={`J'aime, ${likes}`}
            className="flex h-[54px] items-center gap-1.5 rounded-medium border-[1.5px] border-line-2 bg-card px-4 font-bold text-terracotta transition-colors hover:bg-sable-2"
          >
            <LikeHeart liked={liked} size={20} />
            {likes}
          </button>
          <button
            type="button"
            onClick={() => commentsRef.current?.scrollIntoView({ behavior: "smooth" })}
            aria-label={`Commentaires, ${comments.data?.length ?? 0}`}
            className="flex h-[54px] items-center gap-1.5 rounded-medium border-[1.5px] border-line-2 bg-card px-4 font-bold transition-colors hover:bg-sable-2"
          >
            <Icon name="comment" size={20} />
            {comments.data?.length ?? 0}
          </button>
          {!canEdit ? (
            <>
              {/* L'idée d'un autre : la garder passe avant de visiter le site */}
              <Button block icon="bookmark" loading={saving} className="!h-[54px]" onClick={saveCopy}>Enregistrer</Button>
              {href && (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  aria-label="Voir le site"
                  className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-medium border-[1.5px] border-line-2 bg-card transition-colors hover:bg-sable-2"
                >
                  <Icon name="external" size={20} />
                </a>
              )}
            </>
          ) : canMark ? (
            <>
              {/* À faire : le bouton principal dit que c'est fait ; faite : « On l'a refait » */}
              {made ? (
                <Button block variant="ghost" icon="refresh" className="!h-[54px]" onClick={() => done.remember(link)}>{doneWords(link.category).again}</Button>
              ) : (
                <Button block icon="check" className="!h-[54px]" onClick={() => done.remember(link)}>{doneWords(link.category).verb}</Button>
              )}
              {href && (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  aria-label="Voir le site"
                  className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-medium border-[1.5px] border-line-2 bg-card transition-colors hover:bg-sable-2"
                >
                  <Icon name="external" size={20} />
                </a>
              )}
            </>
          ) : href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="flex h-[54px] flex-1 items-center justify-center gap-2 rounded-medium bg-terracotta font-bold text-white transition-colors hover:bg-terracotta-dark"
            >
              Voir le site
              <Icon name="external" size={20} />
            </a>
          ) : (
            <Button block icon="pencil" className="!h-[54px]" onClick={() => editLink(link, onChange)}>Modifier</Button>
          )}
        </div>
      </div>

      {session && (
        <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} title="Idée">
          <div className="flex flex-col gap-2">
            {canMark && !made && <MenuItem icon="check" label="Marquer comme fait" onClick={() => { setMenuOpen(false); done.quick(link); }} />}
            {canMark && made && <MenuItem icon="refresh" label={doneWords(link.category).again} onClick={() => { setMenuOpen(false); done.remember(link); }} />}
            {canEdit && <MenuItem icon="pencil" label="Modifier" onClick={() => { setMenuOpen(false); editLink(link, onChange); }} />}
            {!canEdit && <MenuItem icon="bookmark" label="Enregistrer dans mes idées" onClick={() => { setMenuOpen(false); saveCopy(); }} />}
            <MenuItem icon="share" label="Envoyer l'idée" onClick={() => { setMenuOpen(false); share(); }} />
            {canMark && made && <MenuItem icon="trash" label="Plus fait (retirer)" danger onClick={() => { setMenuOpen(false); void done.unmark(link); }} />}
            {ourIdea && <MenuItem icon="trash" label="Supprimer" danger onClick={remove} />}
            {!ourIdea && link.ownerId && (
              <>
                <MenuItem icon="flag" label="Signaler l'idée" onClick={() => { setMenuOpen(false); setReporting({ type: "idea", id: link.id }); }} />
                <MenuItem icon="flag" label={`Signaler ${link.ownerDisplayName || "l'auteur"}`} onClick={() => { setMenuOpen(false); setReporting({ type: "account", id: link.ownerId }); }} />
                <MenuItem icon="block" label={`Bloquer ${link.ownerDisplayName || "l'auteur"}`} danger onClick={() => void blockAuthor()} />
              </>
            )}
          </div>
        </Sheet>
      )}
      {reporting && <ReportSheet type={reporting.type} id={reporting.id} onClose={() => setReporting(undefined)} />}
    </article>
  );
}

function FollowAuthor({ userId, name }: { userId: string; name?: string }) {
  const [following, setFollowing] = useState<boolean>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    api.follows.isFollowing(userId).then((v) => alive && setFollowing(v)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [userId]);
  if (following === undefined) return null;
  const toggle = async () => {
    setBusy(true);
    try {
      if (following) await api.follows.unfollow(userId);
      else await api.follows.follow(userId);
      setFollowing(!following);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-card p-2.5 pr-3">
      <Avatar name={name} size={36} rounded="rounded-small" />
      <span className="flex-1 text-sm"><strong>{name || "Une tribu"}</strong><span className="text-sec"> partage ses idées</span></span>
      <Button size="sm" variant={following ? "ghost" : "dark"} loading={busy} onClick={toggle}>
        {following ? "Suivie" : "Suivre"}
      </Button>
    </div>
  );
}

const timeFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function Comments({ linkId, list, loading, onChange, canModerate, onRequireAuth, onReport }: {
  linkId: string; list: Comment[]; loading: boolean; onChange: (c: Comment[]) => void; canModerate: boolean; onRequireAuth: () => void;
  onReport: (commentId: string) => void;
}) {
  const session = useSession();
  const { toast, confirm } = useFeedback();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      const c = await api.comments.create(linkId, text.trim());
      onChange([...list, c]);
      setText("");
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c: Comment) => {
    if (!(await confirm({ title: "Supprimer ce commentaire ?", confirmLabel: "Supprimer", danger: true }))) return;
    try {
      await api.comments.delete(c.id);
      onChange(list.filter((x) => x.id !== c.id));
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {loading ? (
        <Spinner className="text-terracotta" />
      ) : list.length === 0 ? (
        <p className="text-sm text-sec">Pas encore de commentaire. Une astuce, un retour d'expérience ?</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {list.map((c, i) => {
            const [bg, ink] = AVATAR_COLORS[i % AVATAR_COLORS.length];
            const mine = c.userId === session?.userId;
            return (
              <li key={c.id} className="flex gap-2.5">
                <Avatar name={c.userDisplayName} color={bg} ink={ink} size={34} rounded="rounded-small" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-2xl rounded-tl-md bg-card px-3.5 py-2.5">
                  <span className="flex items-baseline gap-2 text-[13px]">
                    <strong>{c.userDisplayName || "Membre"}</strong>
                    {c.createdAt && <span className="text-xs text-muted">{timeFmt.format(new Date(c.createdAt))}</span>}
                    {(mine || canModerate) && (
                      <button type="button" onClick={() => remove(c)} aria-label="Supprimer le commentaire" className="ml-auto text-muted hover:text-sortie-ink">
                        <Icon name="trash" size={15} />
                      </button>
                    )}
                    {session && !mine && (
                      <button type="button" onClick={() => onReport(c.id)} aria-label="Signaler le commentaire" className={`${canModerate ? "" : "ml-auto"} -m-2 grid size-8 place-items-center rounded-full text-muted hover:text-sortie-ink`}>
                        <Icon name="flag" size={15} />
                      </button>
                    )}
                  </span>
                  <p className="text-sm break-words whitespace-pre-line text-ecorce-2">{c.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {session ? (
        <form onSubmit={send} className="flex items-end gap-2">
          <label className="sr-only" htmlFor="comment">Votre commentaire</label>
          <textarea
            id="comment"
            rows={1}
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ajouter un commentaire…"
            className="max-h-40 min-h-[48px] flex-1 resize-y rounded-medium border-[1.5px] border-control bg-card px-4 py-3 text-[15px] outline-none placeholder:text-muted focus:border-terracotta"
          />
          <button
            type="submit"
            disabled={busy || !text.trim()}
            aria-label="Envoyer"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-medium bg-ecorce text-sable disabled:opacity-50"
          >
            {busy ? <Spinner size={18} /> : <Icon name="send" size={20} />}
          </button>
        </form>
      ) : (
        <button type="button" onClick={onRequireAuth} className="self-start text-sm font-bold text-terracotta">
          Connectez-vous pour commenter
        </button>
      )}
    </div>
  );
}

/** « Au menu » : ajoute la recette au menu des courses de la tribu, puis montre ses parts. */
function MenuButton({ link }: { link: Link }) {
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const { list } = useShopping();
  const entry = list.menu.find((e) => e.linkId === link.id);
  if (entry) {
    return (
      <RouterLink to="/courses" className="flex h-11 items-center justify-center gap-2 rounded-medium bg-done-bg px-4 text-sm font-bold text-done">
        <Icon name="check" size={16} strokeWidth={2.6} />Au menu · {entry.servings} pers.
        <Icon name="chevronRight" size={16} />
      </RouterLink>
    );
  }
  return (
    <Button
      icon="plus"
      onClick={() => {
        changeShopping({ type: "menu_add", linkId: link.id }, { title: link.title, ingredients: link.ingredients ?? [], imageUrl: link.imageUrl, servings: link.servings });
        toast("Ajoutée au menu des courses", "ok", { action: { label: "Voir", onClick: () => navigate("/courses") } });
      }}
    >
      Au menu
    </Button>
  );
}

/**
 * Idée ouverte depuis un dossier : glisser sur le côté (ou ← → au clavier)
 * passe à l'idée précédente ou suivante du dossier, dans l'ordre affiché.
 * La fiche remplace la précédente dans l'historique : « Retour » ramène au dossier.
 */
function useIdeaSwipe(id: string) {
  const navigate = useNavigate();
  const { links } = useMyData();
  const state = useLocation().state as { sequence?: IdeaSequence; motion?: Motion } | null;
  const around = neighbors(state?.sequence, id);
  const start = useRef<{ x: number; y: number; t: number } | null>(null);

  const go = (to: string | undefined, dir: "forward" | "back") => {
    if (!to) return;
    setMotion("tab", dir);
    navigate(`/links/${to}`, {
      replace: true,
      viewTransition: true,
      // Le retour au dossier rejoue l'ouverture à l'envers, comme depuis la première fiche
      state: { motion: state?.motion ?? "open", sequence: state?.sequence, preview: links.find((l) => l.id === to) },
    });
  };
  const goEvent = useEffectEvent((key: string) => {
    if (key === "ArrowRight") go(around?.next, "forward");
    if (key === "ArrowLeft") go(around?.prev, "back");
  });

  useEffect(() => {
    if (!around) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target as HTMLElement | null;
      // Pas pendant une saisie ni quand une feuille est ouverte
      if (t?.closest("input, textarea, select, [contenteditable=true]") || document.querySelector("[role=dialog]")) return;
      goEvent(e.key);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [around]);

  return {
    around,
    go,
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.target as HTMLElement;
      // Pas depuis un champ, un rail qui défile sur le côté ou une feuille
      const scroller = t.closest("input, textarea, [role=dialog], .overflow-x-auto, [data-no-swipe]");
      start.current = around && e.touches.length === 1 && !scroller ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s = start.current;
      start.current = null;
      if (!s || !around) return;
      const touch = e.changedTouches[0];
      const dir = swipeDirection(touch.clientX - s.x, touch.clientY - s.y, Date.now() - s.t);
      if (dir === -1) go(around.next, "forward");
      if (dir === 1) go(around.prev, "back");
    },
  };
}

/** Sur ordinateur : flèches de part et d'autre de la fiche. */
function SequenceArrows({ around, onGo }: { around: { prev?: string; next?: string }; onGo: (to: string | undefined, dir: "forward" | "back") => void }) {
  const cls = "fixed top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-card shadow-card hover:bg-sable-2 disabled:opacity-30 md:flex";
  return (
    <>
      <button type="button" onClick={() => onGo(around.prev, "back")} disabled={!around.prev} aria-label="Idée précédente du dossier" className={`${cls} left-6`}>
        <Icon name="chevronLeft" size={24} />
      </button>
      <button type="button" onClick={() => onGo(around.next, "forward")} disabled={!around.next} aria-label="Idée suivante du dossier" className={`${cls} right-6`}>
        <Icon name="chevronRight" size={24} />
      </button>
    </>
  );
}
