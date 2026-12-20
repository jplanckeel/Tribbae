import { useState } from "react";
import { Link as RouterLink } from "react-router";
import * as api from "../lib/api";
import { AVATAR_COLORS, categoryMeta, folderColor, type CategoryMeta } from "../lib/categories";
import { countdown, keyDateOf, useFolderChildren } from "../lib/folderStyle";
import { likeFeedback } from "../lib/feedback";
import { useIdeaMorph } from "../lib/transitions";
import { dayBadge, eventDateMs, metaLine, plural, safeImage } from "../lib/format";
import { useMyData } from "../lib/data";
import { useSession } from "../lib/session";
import type { Folder, Link } from "../lib/types";
import { AUDIENCE_LABEL, folderAudience } from "../lib/visibility";
import { FolderCover, FolderGlyph } from "./FolderCover";
import Icon from "./Icon";
import { Avatar } from "./ui";
import { DoneTick, useDoneIfAny } from "./Done";
import { dimmedCard, dimmedTitle, doneMeta, familiesLabel, folderProgress } from "../lib/done";
import GiftTag from "./GiftTag";
import VisibilityBadge, { IdeaVisibility } from "./VisibilityBadge";

/** Contour de l'idée d'où l'on vient (dossier ouvert depuis sa fiche). */
const highlightStyle = (color?: string): React.CSSProperties | undefined =>
  color ? { outline: `2px solid ${color}`, outlineOffset: 2 } : undefined;

/** « par Camille » pour l'idée d'un autre compte (tribu, communauté), sinon "". */
function useAuthor(link: Link): string {
  const session = useSession();
  return link.ownerDisplayName && link.ownerId !== session?.userId ? `par ${link.ownerDisplayName}` : "";
}

/** Visuel d'une idée : photo si disponible, sinon fond pastel + icône de catégorie. */
export function IdeaVisual({ link, height, iconSize = 46, className = "", style }: {
  link: Link; height?: number; iconSize?: number; className?: string; style?: React.CSSProperties;
}) {
  const cat = categoryMeta(link.category);
  const img = safeImage(link.imageUrl);
  const [broken, setBroken] = useState(false);
  return (
    <div className={`relative flex items-center justify-center overflow-hidden ${cat.bg} ${cat.ic} ${className}`} style={{ height, ...style }}>
      {img && !broken ? (
        <img
          src={img}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <Icon name={cat.icon} size={iconSize} className="opacity-55" />
      )}
      {/* Liste de cadeaux : réservé ou offert, jamais par qui */}
      {link.giftStatus && <GiftTag status={link.giftStatus} className="absolute bottom-2 left-2 shadow-[0_0_0_2px_var(--color-card)]" />}
    </div>
  );
}

function CategoryBadge({ cat }: { cat: CategoryMeta }) {
  return (
    <span className={`absolute top-2.5 left-2.5 rounded-full bg-card px-2.5 py-1 text-xs font-semibold ${cat.ic}`}>
      {cat.label}
    </span>
  );
}

/** Bouton « J'aime » posé sur une carte. Gère l'état optimiste. */
/**
 * Cœur d'un bouton j'aime : quand on vient d'aimer, il part de 40 %, grossit
 * à 125 % puis se pose (maquette « Animations utiles »). Comme Modifier.likePop
 * côté Android.
 */
export function LikeHeart({ liked, size }: { liked: boolean; size: number }) {
  const [seen, setSeen] = useState({ liked, n: 0 });
  // Ajusté pendant le rendu : l'animation ne joue qu'au passage à « aimé »
  if (liked !== seen.liked) setSeen({ liked, n: liked ? seen.n + 1 : seen.n });
  return (
    <span key={seen.n} className={liked && seen.n > 0 ? "like-pop" : "inline-flex"}>
      <Icon name="heart" size={size} filled={liked} />
    </span>
  );
}

export function LikeButton({ link, className = "", onRequireAuth, onUnliked }: {
  link: Link; className?: string; onRequireAuth?: () => void; onUnliked?: () => void;
}) {
  const session = useSession();
  const [liked, setLiked] = useState(!!link.likedByMe);
  const [count, setCount] = useState(link.likeCount ?? 0);
  const [busy, setBusy] = useState(false);

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!session) return onRequireAuth?.();
    if (busy) return;
    setBusy(true);
    const next = !liked;
    if (next) likeFeedback();
    setLiked(next);
    setCount((c) => c + (next ? 1 : -1));
    try {
      const r = next ? await api.links.like(link.id) : await api.links.unlike(link.id);
      if (typeof r?.likeCount === "number") setCount(r.likeCount);
      if (!next) onUnliked?.();
    } catch {
      setLiked(!next);
      setCount((c) => c + (next ? -1 : 1));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={liked}
      aria-label={liked ? `Je n'aime plus (${count})` : `J'aime (${count})`}
      className={`hit flex h-[34px] w-[34px] items-center justify-center rounded-full bg-white/90 text-link backdrop-blur-sm transition-transform active:scale-90 ${className}`}
    >
      <LikeHeart liked={liked} size={16} />
    </button>
  );
}

/** Carte « rail » de l'accueil (210 px). */
export function RailCard({ link }: { link: Link }) {
  const cat = categoryMeta(link.category);
  const author = useAuthor(link);
  const meta = [metaLine(link), author].filter(Boolean).join(" · ");
  const morph = useIdeaMorph(link);
  return (
    <RouterLink
      to={`/links/${link.id}`}
      {...morph.linkProps}
      className="w-[210px] shrink-0 snap-start overflow-hidden rounded-large bg-card shadow-card transition-transform hover:-translate-y-0.5"
    >
      <div className="relative">
        <IdeaVisual link={link} height={120} style={morph.visualStyle} />
        <CategoryBadge cat={cat} />
        <IdeaVisibility link={link} className="absolute bottom-2 left-2" />
      </div>
      <div className="flex flex-col gap-1 px-3.5 pt-3 pb-3.5">
        <span className="line-clamp-2 font-display text-base leading-tight font-bold" style={morph.titleStyle}>{link.title}</span>
        {meta && <span className="text-[13px] text-sec">{meta}</span>}
      </div>
    </RouterLink>
  );
}

// Hauteurs variées pour l'effet mosaïque de l'Explorer
const MOSAIC = [150, 110, 100, 120, 140, 96];

/** Carte de la mosaïque (Explorer, J'aime, dossiers). */
export function GridCard({ link, index = 0, onRequireAuth, onUnliked, highlight, done }: {
  link: Link; index?: number; onRequireAuth?: () => void; onUnliked?: () => void; highlight?: string;
  /** Dossier de la tribu : coche « C'est fait » et état de l'idée (jamais dans Explorer). */
  done?: boolean;
}) {
  const cat = categoryMeta(link.category);
  const meta = metaLine(link) || cat.label;
  const author = useAuthor(link);
  const morph = useIdeaMorph(link);
  const [now] = useState(() => Date.now());
  const actions = useDoneIfAny();
  const state = doneMeta(link, now, !!done, !!done && !!actions?.canMark(link));
  const families = familiesLabel(link.doneFamilies);
  return (
    <RouterLink
      to={`/links/${link.id}`}
      {...morph.linkProps}
      style={highlightStyle(highlight)}
      className={`mb-3 block break-inside-avoid overflow-hidden rounded-[20px] bg-card shadow-card transition-transform hover:-translate-y-0.5 ${dimmedCard(link, !!done)}`}
    >
      <div className="relative">
        <IdeaVisual link={link} height={MOSAIC[index % MOSAIC.length]} iconSize={40} style={morph.visualStyle} />
        <LikeButton link={link} onRequireAuth={onRequireAuth} onUnliked={onUnliked} className="absolute top-2 right-2" />
        <IdeaVisibility link={link} className="absolute bottom-2 left-2" />
        {done && <DoneTick link={link} className="absolute right-0.5 bottom-0.5" />}
      </div>
      <div className="flex flex-col gap-1 px-3 pt-2.5 pb-3">
        <span className={`line-clamp-3 font-display text-[15px] leading-tight font-bold ${dimmedTitle(link, !!done)}`} style={morph.titleStyle}>{link.title}</span>
        <span className={`text-xs ${state?.className ?? "text-sec"}`}>{state?.text ?? meta}</span>
        {author && <span className="truncate text-xs text-sec">{author}</span>}
        {families && (
          <span className="flex items-center gap-1 self-start rounded-full bg-done-bg px-2 py-0.5 text-[11px] font-bold text-done">
            <Icon name="check" size={11} />{families}
          </span>
        )}
        {(link.likeCount ?? 0) > 0 && (
          <span className="flex items-center gap-1 text-xs text-sec">
            <Icon name="heart" size={13} />
            {link.likeCount}
          </span>
        )}
      </div>
    </RouterLink>
  );
}

/** Tuile de la vue « Mosaïque » d'un dossier : visuel plein, titre en surimpression. */
export function MosaicTile({ link, large, highlight, done }: { link: Link; large?: boolean; highlight?: string; done?: boolean }) {
  const cat = categoryMeta(link.category);
  const morph = useIdeaMorph(link);
  return (
    <RouterLink
      to={`/links/${link.id}`}
      {...morph.linkProps}
      style={highlightStyle(highlight)}
      className={`group relative block overflow-hidden rounded-[20px] shadow-card transition-transform hover:-translate-y-0.5 ${large ? "row-span-2" : ""} ${dimmedCard(link, !!done)}`}
    >
      <IdeaVisual link={link} iconSize={large ? 56 : 36} className="h-full" style={morph.visualStyle} />
      <CategoryBadge cat={cat} />
      <IdeaVisibility link={link} className="absolute top-2.5 right-2.5" />
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgba(42,22,18,0.78)] to-transparent px-3 pt-8 pb-2.5">
        <span className={`line-clamp-2 font-display leading-tight font-bold text-white ${large ? "text-[17px]" : "text-sm"} ${done ? "pr-10" : ""} ${dimmedTitle(link, !!done)}`} style={morph.titleStyle}>{link.title}</span>
      </span>
      {done && <DoneTick link={link} className="absolute right-0.5 bottom-0.5" />}
    </RouterLink>
  );
}

/** Ligne compacte (listes, résultats). */
export function RowCard({ link, trailing, highlight, done }: { link: Link; trailing?: React.ReactNode; highlight?: string; done?: boolean }) {
  const cat = categoryMeta(link.category);
  const meta = metaLine(link);
  const author = useAuthor(link);
  const morph = useIdeaMorph(link);
  const [now] = useState(() => Date.now());
  const actions = useDoneIfAny();
  const state = doneMeta(link, now, !!done, !!done && !!actions?.canMark(link));
  const isDone = (link.doneCount ?? 0) > 0;
  return (
    <RouterLink to={`/links/${link.id}`} {...morph.linkProps}
      style={highlightStyle(highlight)} className={`flex items-center gap-3 rounded-[18px] bg-card p-2.5 pr-3.5 shadow-card ${dimmedCard(link, !!done)}`}>
      <span className="relative shrink-0">
        <IdeaVisual link={link} height={56} iconSize={24} className="w-14 rounded-[14px]" style={morph.visualStyle} />
        {/* Vue liste : la coche d'une idée faite se pose sur la miniature */}
        {done && isDone && <DoneTick link={link} small className="absolute -right-1 -bottom-1" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`truncate text-[15px] font-bold ${dimmedTitle(link, !!done)}`} style={morph.titleStyle}>{link.title}</span>
        <span className={`truncate text-[13px] ${state?.className ?? "text-sec"}`}>{state?.text ?? [cat.label, meta, author].filter(Boolean).join(" · ")}</span>
      </span>
      <IdeaVisibility link={link} />
      {done && !isDone ? <DoneTick link={link} className="-my-1.5 -mr-2" /> : null}
      {trailing ?? (done && !isDone ? null : <Icon name="chevronRight" size={18} className="text-muted" />)}
    </RouterLink>
  );
}

/** Tuile de catégorie arrondie (accueil). */
export function CategoryTile({ cat, count, to }: { cat: CategoryMeta; count?: number; to: string }) {
  return (
    <RouterLink to={to} className="group flex w-[76px] shrink-0 snap-start flex-col items-center gap-1.5">
      <span className={`flex h-16 w-16 items-center justify-center rounded-large transition-transform group-hover:-translate-y-0.5 ${cat.bg} ${cat.ic}`}>
        <Icon name={cat.icon} size={28} />
      </span>
      <span className="text-[13px] font-semibold">{cat.plural}</span>
      {count !== undefined && <span className="-mt-1.5 text-xs text-muted">{count}</span>}
    </RouterLink>
  );
}

/** Pastilles d'avatars des collaborateurs d'un dossier. */
export function AvatarStack({ names, label }: { names: string[]; label?: string }) {
  return (
    <span className="flex items-center">
      {names.slice(0, 3).map((n, i) => {
        const [bg, ink] = AVATAR_COLORS[i % AVATAR_COLORS.length];
        return <Avatar key={i} name={n} color={bg} ink={ink} className={`border-2 border-card ${i ? "-ml-2" : ""}`} />;
      })}
      {label && <span className="ml-1.5 text-xs text-sec">{label}</span>}
    </span>
  );
}

/** Compte à rebours d'un dossier, s'il a une date clé à venir. */
function useCountdown(folder: Folder) {
  return countdown(keyDateOf(folder), folder.keyDateType);
}

/** Avatars des enfants « Pour qui » d'un dossier. */
function ChildAvatars({ folder, size = 26 }: { folder: Folder; size?: number }) {
  const kids = useFolderChildren(folder);
  if (!kids.length) return null;
  return (
    <span className="flex" aria-label={`Pour ${kids.map((k) => k.child.name).join(", ")}`}>
      {kids.slice(0, 3).map(({ child, colors: [bg, ink] }, i) => (
        <Avatar key={child.id} name={child.name} color={bg} ink={ink} size={size} className={`border-2 border-card ${i ? "-ml-2" : ""}`} />
      ))}
      {kids.length > 3 && <Avatar name={`+${kids.length - 3}`} color="var(--color-braise)" size={size} className="-ml-2 border-2 border-card" />}
    </span>
  );
}

/** « 12 idées · privé », « 23 idées · avec Camille », « par Léa »… */
function folderMeta(folder: Folder, n: number, showOwner?: boolean): string {
  const collaborators = folder.collaborators ?? [];
  const who = showOwner && folder.ownerDisplayName
    ? `par ${folder.ownerDisplayName}`
    : folder.visibility === "VISIBILITY_PUBLIC"
      ? "public"
      : collaborators.length
        ? `avec ${collaborators[0].displayName || collaborators[0].email || "un proche"}${collaborators.length > 1 ? ` +${collaborators.length - 1}` : ""}`
        : "privé";
  return [plural(n, "idée", "idées"), who].filter(Boolean).join(" · ");
}

/**
 * Carte dossier « intercalaire » (maquette « Mes idées ») : onglet, bannière,
 * compte à rebours, icône à cheval, nom et méta. Sert aussi pour la communauté.
 */
export function FolderCard({ folder, count, showOwner }: { folder: Folder; count?: number; showOwner?: boolean }) {
  const color = folderColor(folder.color);
  const n = count ?? folder.linkCount ?? 0;
  const cd = useCountdown(folder);
  const { peers, links } = useMyData();
  const audience = folderAudience(folder, peers);
  // Avancement : seulement pour les dossiers dont on a les idées (les nôtres)
  const progress = folderProgress(links.filter((l) => l.folderId === folder.id), !!folder.giftReservations);
  const tab = audience === "public" ? "var(--color-vis-public-ink)" : audience === "shared" ? "var(--color-vis-shared-bg)" : color.mid;
  return (
    <RouterLink to={`/dossiers/${folder.id}`} aria-label={`${folder.name}, ${AUDIENCE_LABEL[audience]}`} className="group relative block pt-2.5 transition-transform hover:-translate-y-0.5">
      <span aria-hidden="true" className="absolute top-0 left-0 h-[22px] w-[58px] rounded-t-[10px] rounded-tr-[12px]" style={{ background: tab }} />
      <div className="relative overflow-hidden rounded-[20px] rounded-tl-none bg-card shadow-card">
        <div className="relative h-16 overflow-hidden">
          <FolderCover folder={folder} />
          {cd && (
            <span className="absolute top-2 right-2 rounded-lg px-[7px] py-[3px] text-[11px] font-extrabold text-on-solid" style={{ background: color.solid }}>
              {cd.label}
            </span>
          )}
          {folder.aiGenerated && !cd && (
            <span className="absolute top-2 right-2 flex items-center gap-1 rounded-lg bg-prune px-[7px] py-[3px] text-[11px] font-bold text-sable">
              <Icon name="sparkle" size={11} />IA
            </span>
          )}
        </div>
        <div className="relative -mt-[18px] flex flex-col gap-2 px-3 pb-3">
          <span className="flex items-end justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-[13px] border-[3px] border-card text-on-solid" style={{ background: color.solid }}>
              <FolderGlyph icon={folder.icon} size={20} />
            </span>
            {audience !== "private" && <VisibilityBadge audience={audience} iconOnly />}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="line-clamp-2 font-display text-[15px] leading-tight font-bold">{folder.name}</span>
            <span className="flex items-center gap-1 text-xs text-sec">
              {folderMeta(folder, n, showOwner)}
              {!showOwner && <ChildAvatars folder={folder} size={16} />}
            </span>
            {progress && !showOwner && (
              <span className="mt-1.5 flex items-center gap-2 text-xs text-sec" aria-label={`${progress.done} sur ${progress.total} faites`}>
                <span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-sable-2">
                  <span className="block h-full rounded-full bg-done" style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }} />
                </span>
                <span aria-hidden="true">{progress.done}/{progress.total}</span>
              </span>
            )}
          </span>
        </div>
      </div>
    </RouterLink>
  );
}

/** Grande carte d'un dossier épinglé en haut de « Mes idées ». */
export function PinnedFolderCard({ folder, count }: { folder: Folder; count?: number }) {
  const color = folderColor(folder.color);
  const n = count ?? folder.linkCount ?? 0;
  const cd = useCountdown(folder);
  const sub = [folder.description, plural(n, "idée", "idées")].filter(Boolean).join(" · ");
  const { peers } = useMyData();
  const audience = folderAudience(folder, peers);
  return (
    <RouterLink to={`/dossiers/${folder.id}`} aria-label={`${folder.name}, ${AUDIENCE_LABEL[audience]}`} className="relative block overflow-hidden rounded-[24px] bg-card shadow-card transition-transform hover:-translate-y-0.5">
      <div className="relative h-24 overflow-hidden">
        <FolderCover folder={folder} />
        {cd && (
          <span
            className="absolute top-3 left-3 rounded-[10px] px-2.5 py-[5px] text-xs font-extrabold"
            style={folder.keyDateType === "vacances" ? { background: "var(--color-ecorce)", color: "var(--color-sable)" } : { background: color.solid, color: "var(--color-on-solid)" }}
          >
            {cd.label}
          </span>
        )}
        <VisibilityBadge audience={audience} className="absolute top-3 right-3" />
      </div>
      <div className="relative -mt-[22px] flex items-center gap-3 px-3.5 pb-3.5">
        <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[17px] border-[3px] border-card text-on-solid" style={{ background: color.solid }}>
          <FolderGlyph icon={folder.icon} size={25} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 pt-[22px]">
          <span className="truncate font-display text-lg font-extrabold">{folder.name}</span>
          <span className="truncate text-[13px] text-sec">{sub}</span>
        </span>
        <span className="pt-[22px]"><ChildAvatars folder={folder} /></span>
      </div>
    </RouterLink>
  );
}

/**
 * Carte d'idée de la grille bureau (maquette « Web · Explorer ») : grand
 * visuel, pastille catégorie (et date d'une sortie), titre, âge · prix · j'aime.
 */
export function IdeaCard({ link, onRequireAuth }: { link: Link; onRequireAuth?: () => void }) {
  const cat = categoryMeta(link.category);
  const at = eventDateMs(link.eventDate);
  const badge = at ? `${cat.label} · ${dayBadge(at).weekday.toLowerCase()} ${dayBadge(at).day}` : cat.label;
  const likes = link.likeCount ?? 0;
  const author = useAuthor(link);
  const meta = [metaLine(link), author, likes > 0 ? `${likes} j'aime` : ""].filter(Boolean).join(" · ");
  const morph = useIdeaMorph(link);
  return (
    <RouterLink
      to={`/links/${link.id}`}
      {...morph.linkProps}
      className="group overflow-hidden rounded-[22px] bg-card shadow-card transition-transform hover:-translate-y-0.5"
    >
      <div className="relative">
        <IdeaVisual link={link} height={160} iconSize={56} style={morph.visualStyle} />
        <span className={`absolute top-3 left-3 rounded-full bg-card px-2.5 py-[5px] text-xs font-bold ${cat.ink}`}>{badge}</span>
        <LikeButton link={link} onRequireAuth={onRequireAuth} className="absolute top-2.5 right-2.5" />
        <IdeaVisibility link={link} className="absolute bottom-2.5 left-2.5" />
      </div>
      <div className="flex flex-col gap-1.5 px-4 pt-3.5 pb-4">
        <span className="line-clamp-2 font-display text-[17px] leading-[1.2] font-bold" style={morph.titleStyle}>{link.title}</span>
        {meta && <span className="text-sm text-sec">{meta}</span>}
      </div>
    </RouterLink>
  );
}

/**
 * Carte « liste » d'un dossier public (maquette « Les listes qui plaisent aux
 * tribus ») : bandeau coloré (ou image du dossier), nom, auteur · idées · j'aime.
 */
export function ListCard({ folder }: { folder: Folder }) {
  const color = folderColor(folder.color);
  const banner = safeImage(folder.bannerUrl);
  const n = folder.linkCount ?? 0;
  const likes = folder.likeCount ?? 0;
  const meta = [
    folder.ownerDisplayName ? `par ${folder.ownerDisplayName}` : "",
    plural(n, "idée", "idées"),
    likes > 0 ? `${likes} j'aime` : "",
  ].filter(Boolean).join(" · ");
  return (
    <RouterLink
      to={`/dossiers/${folder.id}`}
      className="overflow-hidden rounded-[24px] bg-card shadow-card transition-transform hover:-translate-y-0.5"
    >
      <div className="relative h-[130px] overflow-hidden" style={{ background: color.bg }}>
        {banner && !folder.cover ? (
          <img src={banner} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <FolderCover folder={folder} />
        )}
        {folder.aiGenerated && (
          <span className="absolute top-3 left-3 flex items-center gap-1 rounded-lg bg-prune px-2 py-1 text-xs font-semibold text-sable">
            <Icon name="sparkle" size={12} />IA
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1.5 px-[18px] pt-4 pb-[18px]">
        <span className="line-clamp-2 font-display text-[19px] leading-tight font-bold">{folder.name}</span>
        <span className="text-sm text-sec">{meta}</span>
      </div>
    </RouterLink>
  );
}

/** Carte prune « l'IA prépare une liste » glissée dans les grilles. */
export function AiCard({ title, text, onClick, className = "" }: { title: string; text?: string; onClick: () => void; className?: string }) {
  return (
    <div className={`flex flex-col justify-between gap-3 rounded-[24px] bg-prune p-[22px] text-sable ${className}`}>
      <Icon name="sparkles" size={30} className="text-soleil" />
      <span className="font-display text-[21px] leading-[1.2] font-bold">{title}</span>
      {text && <span className="text-sm text-prune-soft">{text}</span>}
      <button
        type="button"
        onClick={onClick}
        className="self-start rounded-[14px] bg-soleil px-4 py-2.5 text-sm font-bold text-ecorce transition-colors hover:bg-card"
      >
        Essayer
      </button>
    </div>
  );
}

/** Rail horizontal défilant (déborde à droite comme sur la maquette). */
export function Rail({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 md:-mx-6 md:scroll-px-6 md:px-6"
    >
      {children}
    </div>
  );
}
