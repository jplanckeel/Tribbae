import { useMemo, useState } from "react";
import { Link as RouterLink, useSearchParams } from "react-router";
import { FolderCard, GridCard, PinnedFolderCard } from "../components/cards";
import { useComposer } from "../components/Composer";
import Icon from "../components/Icon";
import { Page } from "../components/Shell";
import TagSetEditor from "../components/TagSetEditor";
import { TagsImportBanner } from "../components/TagQueue";
import { TagFilterRow } from "../components/Tags";
import { Button, EmptyState, ErrorNote, PageHeader, PageSpinner } from "../components/ui";
import * as api from "../lib/api";
import { CATEGORIES, categoryBySlug, normalizeCategory, type CategoryMeta } from "../lib/categories";
import { useMyData } from "../lib/data";
import { viewOf } from "../lib/shopping";
import { useShopping } from "../lib/shoppingStore";
import { plural } from "../lib/format";
import { countdown, keyDateOf } from "../lib/folderStyle";
import { byRecent } from "../lib/links";
import { chipId, tagFilter } from "../lib/tagSets";
import type { CategoryKey, Folder, Link } from "../lib/types";
import { useAsync } from "../lib/useAsync";
import Seo from "../components/Seo";

const FOLDER_SORTS = [
  { key: "recent", label: "Récents" },
  { key: "date", label: "Date clé" },
  { key: "name", label: "A → Z" },
] as const;
type FolderSort = (typeof FOLDER_SORTS)[number]["key"];

function sortFolders(list: Folder[], sort: FolderSort): Folder[] {
  if (sort === "name") return [...list].sort((a, b) => a.name.localeCompare(b.name, "fr"));
  if (sort === "date") {
    // Prochaine date clé d'abord, puis les dossiers sans date
    const days = (f: Folder) => countdown(keyDateOf(f), f.keyDateType)?.days ?? Infinity;
    return [...list].sort((a, b) => days(a) - days(b) || (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
  }
  return [...list].sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
}

const TABS = [
  { key: "dossiers", label: "Dossiers" },
  { key: "jaime", label: "J'aime" },
  { key: "tags", label: "Tags" },
] as const;

export default function MyIdeas() {
  const { links, folders, loading, error, reload, tagSets } = useMyData();
  const { newFolder, newLink } = useComposer();
  const [params, setParams] = useSearchParams();
  // « favoris » : ancien nom de l'onglet, resté dans les liens déjà enregistrés
  const vue = params.get("vue") === "favoris" ? "jaime" : params.get("vue");
  const tab = TABS.find((t) => t.key === vue)?.key ?? "dossiers";
  const liked = useAsync(() => api.links.liked(), []);
  const cat = categoryBySlug(params.get("cat") ?? undefined);
  const tags = params.getAll("tag");
  const [folderSort, setFolderSort] = useState<FolderSort>("recent");

  const setTab = (key: string) => setParams(key === "dossiers" ? {} : { vue: key }, { replace: true });

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of links) if (l.folderId) m.set(l.folderId, (m.get(l.folderId) ?? 0) + 1);
    return m;
  }, [links]);
  const loose = links.filter((l) => !l.folderId);
  const pinned = folders.filter((f) => f.pinned);
  const others = sortFolders(folders.filter((f) => !f.pinned), folderSort);
  const tagTotal = useMemo(() => tagFilter(links, [], tagSets).chips.length, [links, tagSets]);
  const tabCounts: Record<string, number> = { dossiers: folders.length, jaime: liked.data?.length ?? 0, tags: tagTotal };
  // « Les courses » de la tribu : la carte passe en tête quand le menu n'est pas vide
  const shopping = useShopping();
  const toBuy = useMemo(() => viewOf(shopping.list).arranged.remaining, [shopping.list]);
  const menuCount = shopping.list.menu.length;

  if (loading && !links.length && !folders.length) return <PageSpinner />;

  // Vue filtrée par catégorie (depuis les tuiles de l'accueil), affinée par tags
  if (cat) {
    return (
      <CategoryIdeas
        cat={cat}
        selected={tags}
        onTags={(next) => {
          const p = new URLSearchParams({ cat: cat.slug });
          for (const k of next) p.append("tag", k);
          setParams(p, { replace: true });
        }}
        onAdd={() => newLink({ category: cat.key })}
      />
    );
  }

  return (
    <Page>
      <Seo title="Mes idées · Tribbae" noindex />
      <PageHeader
        title="Mes idées"
        subtitle={[plural(links.length, "idée", "idées"), plural(folders.length, "dossier", "dossiers"), plural(tagTotal, "tag", "tags")].join(" · ")}
      />

      <TagsImportBanner />

      {error && (
        <div className="flex items-center gap-3">
          <ErrorNote>{error.message}</ErrorNote>
          <Button variant="ghost" size="sm" onClick={reload}>Réessayer</Button>
        </div>
      )}

      <div role="tablist" aria-label="Affichage" className="grid h-12 grid-cols-3 gap-1 rounded-2xl bg-sable-2 p-1 md:max-w-md">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`flex items-center justify-center gap-1.5 rounded-small text-sm transition-colors ${tab === t.key ? "bg-card font-bold shadow-[0_1px_4px_rgba(58,33,27,0.1)]" : "font-semibold text-sec hover:text-ecorce"}`}
          >
            {t.key === "dossiers" && <Icon name="tipi" size={17} className={tab === t.key ? "text-terracotta" : ""} />}
            {t.label}
            {tabCounts[t.key] > 0 && <span className="text-xs font-semibold text-muted">{tabCounts[t.key]}</span>}
          </button>
        ))}
      </div>

      {tab === "dossiers" && (
        <>
          <RouterLink
            to="/courses"
            className={`flex items-center gap-3 rounded-[18px] px-3.5 py-3 shadow-card transition-transform hover:-translate-y-0.5 md:max-w-md ${menuCount ? "bg-ecorce text-sable" : "bg-card"}`}
          >
            <span className={`flex h-10 w-10 items-center justify-center rounded-small ${menuCount ? "bg-terracotta text-white" : "bg-recette-bg text-recette-ic"}`}>
              <Icon name="cart" size={20} />
            </span>
            <span className="flex flex-1 flex-col">
              <span className="text-[15px] font-bold">Les courses</span>
              <span className={`text-[13px] ${menuCount ? "opacity-80" : "text-sec"}`}>
                {menuCount
                  ? `${plural(menuCount, "recette", "recettes")} au menu · ${toBuy} à prendre`
                  : toBuy
                    ? `${toBuy} à prendre`
                    : "Le menu de la semaine et la liste, avec la tribu"}
              </span>
            </span>
            <Icon name="chevronRight" size={20} className={menuCount ? "opacity-70" : "text-muted"} />
          </RouterLink>

          {pinned.length > 0 && (
            <section aria-labelledby="pinned-title" className="flex flex-col gap-3">
              <h2 id="pinned-title" className="flex items-center gap-1.5 text-xs font-extrabold tracking-[0.8px] text-sec uppercase">
                <PinGlyph />Épinglés
              </h2>
              <div className="grid gap-3.5 md:grid-cols-2">
                {pinned.map((f) => <PinnedFolderCard key={f.id} folder={f} count={counts.get(f.id) ?? f.linkCount} />)}
              </div>
            </section>
          )}

          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold tracking-[0.8px] text-sec uppercase">Tous les dossiers</h2>
            <label className="flex items-center gap-1 text-[13px] font-semibold text-sec">
              <span className="sr-only">Trier les dossiers</span>
              <select
                value={folderSort}
                onChange={(e) => setFolderSort(e.target.value as FolderSort)}
                className="cursor-pointer appearance-none bg-transparent pr-1 text-right font-semibold outline-none focus-visible:underline"
              >
                {FOLDER_SORTS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
              </select>
              <Icon name="chevronDown" size={14} />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {others.map((f) => <FolderCard key={f.id} folder={f} count={counts.get(f.id) ?? f.linkCount} />)}
            {loose.length > 0 && (
              <RouterLink
                to="/dossiers/non-rangees"
                className="relative flex flex-col gap-3.5 overflow-hidden rounded-large bg-card p-3.5 shadow-card transition-transform hover:-translate-y-0.5"
              >
                <span aria-hidden="true" className="absolute -top-3.5 -right-3.5 h-16 w-16 rounded-full bg-sable-2" />
                <span className="relative flex h-11 w-11 items-center justify-center rounded-[14px] bg-sec text-white">
                  <Icon name="bookmark" size={22} />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="font-display text-base font-bold">Non rangées</span>
                  <span className="text-[13px] text-sec">{plural(loose.length, "idée", "idées")}</span>
                </span>
              </RouterLink>
            )}
            <button
              type="button"
              onClick={newFolder}
              className="flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-large border-2 border-dashed border-dash text-sm font-bold text-sec transition-colors hover:bg-sable-2/60"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-sable-2 text-terracotta">
                <Icon name="plus" size={22} />
              </span>
              Nouveau dossier
            </button>
          </div>
        </>
      )}

      {tab === "jaime" && (
        <Liked
          list={liked.data ?? []}
          loading={liked.loading}
          error={liked.error}
          onRetry={liked.reload}
          onUnliked={(id) => liked.setData((list) => (list ?? []).filter((l) => l.id !== id))}
        />
      )}
      {tab === "tags" && <TagsByCategory />}
    </Page>
  );
}

/** Punaise « Épinglés » (maquette Mes idées). */
function PinGlyph({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="icon text-terracotta">
      <path d="M9 4h6l-1 6 3 3H7l3-3z M12 13v7" />
    </svg>
  );
}

function Liked({ list, loading, error, onRetry, onUnliked }: {
  list: Link[]; loading: boolean; error?: Error; onRetry: () => void; onUnliked: (id: string) => void;
}) {
  if (error && !list.length) {
    return (
      <div className="flex flex-col items-start gap-3">
        <ErrorNote>{error.message}</ErrorNote>
        <Button variant="ghost" size="sm" onClick={onRetry}>Réessayer</Button>
      </div>
    );
  }
  if (!list.length) {
    if (loading) return null;
    return (
      <EmptyState
        icon="heart"
        title="Pas encore de J'aime"
        text="Touchez le cœur d'une idée pour la retrouver ici en un clin d'œil."
      />
    );
  }
  return (
    <div className="columns-2 gap-3 md:columns-3 lg:columns-4">
      {list.map((l, i) => <GridCard key={l.id} link={l} index={i} onUnliked={() => onUnliked(l.id)} />)}
    </div>
  );
}

/** Onglet Tags : les tags utilisés, rangés par catégorie ; un toucher ouvre la catégorie filtrée. */
function TagsByCategory() {
  const { links, tagSets } = useMyData();
  const [editing, setEditing] = useState<CategoryKey | null>(null);
  const groups = useMemo(
    () => CATEGORIES.map((c) => ({ cat: c, chips: tagFilter(links.filter((l) => l.category === c.key), [], tagSets).chips })).filter((g) => g.chips.length),
    [links, tagSets],
  );
  return (
    <div className="flex flex-col gap-5">
      {groups.length ? groups.map(({ cat, chips }) => (
        <section key={cat.key} className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className={`flex h-8 w-8 items-center justify-center rounded-[10px] ${cat.bg} ${cat.ic}`}><Icon name={cat.icon} size={17} /></span>
            <RouterLink to={`/mes-idees?cat=${cat.slug}`} className="font-display text-lg font-bold">{cat.plural}</RouterLink>
            <button type="button" onClick={() => setEditing(cat.key)} aria-label={`Modifier les tags des ${cat.plural.toLowerCase()}`} className="ml-auto flex h-9 w-9 items-center justify-center rounded-xl bg-sable-2 text-sec hover:text-ecorce">
              <Icon name="pencil" size={16} />
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <RouterLink
                key={c.id}
                to={`/mes-idees?cat=${cat.slug}&tag=${encodeURIComponent(c.key)}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-card px-3 text-[13px] font-semibold shadow-[inset_0_0_0_1.5px_var(--color-line-2)] hover:bg-sable-2"
              >
                {c.label}<span className="font-medium opacity-65">{c.count}</span>
              </RouterLink>
            ))}
          </div>
        </section>
      )) : (
        <EmptyState icon="tag" title="Aucun tag" text="Cochez des tags quand vous rangez une idée (dessert, dehors, jour de pluie…) pour la retrouver d'un geste." />
      )}
      {editing && <TagSetEditor category={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

/** Idées de la tribu dans une catégorie, avec la ligne de tags pour affiner. */
function CategoryIdeas({ cat, selected, onTags, onAdd }: {
  cat: CategoryMeta;
  selected: string[];
  onTags: (keys: string[]) => void;
  onAdd: () => void;
}) {
  const { links, tagSets } = useMyData();
  const [editing, setEditing] = useState(false);
  const inCat = useMemo(() => links.filter((l) => normalizeCategory(l.category) === cat.key).sort(byRecent), [links, cat.key]);
  const result = useMemo(() => tagFilter(inCat, selected.map((k) => chipId(cat.key, k)), tagSets), [inCat, selected, cat.key, tagSets]);
  const noun: [string, string] = [cat.label.toLowerCase(), cat.plural.toLowerCase()];
  return (
    <Page>
      <Seo title={`Mes ${cat.plural.toLowerCase()} · Tribbae`} noindex />
      <div className="flex items-center gap-3">
        <RouterLink to="/mes-idees" aria-label="Retour à mes idées" className="flex h-11 w-11 items-center justify-center rounded-full bg-card shadow-soft hover:bg-sable-2">
          <Icon name="chevronLeft" size={22} />
        </RouterLink>
        <span className={`flex h-11 w-11 items-center justify-center rounded-[14px] ${cat.bg} ${cat.ic}`}>
          <Icon name={cat.icon} size={22} />
        </span>
        <div className="flex flex-col">
          <h1 className="font-display text-[28px] leading-tight font-extrabold tracking-[-0.6px]">{cat.plural}</h1>
          <span className="text-sm text-sec">{plural(inCat.length, "idée", "idées")} dans la tribu</span>
        </div>
      </div>
      {result.chips.length ? (
        <TagFilterRow
          result={result}
          noun={noun}
          onToggle={(c) => onTags(c.active ? selected.filter((k) => k !== c.key) : [...result.active.map((id) => id.split("|")[1]), c.key])}
          onClear={() => onTags([])}
          onEdit={() => setEditing(true)}
        />
      ) : inCat.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-sec">
          Cochez des tags sur vos {cat.plural.toLowerCase()} pour les retrouver ici d'un geste.
          <button type="button" onClick={() => setEditing(true)} className="font-bold text-terracotta-dark">Voir les tags</button>
        </p>
      )}
      {result.list.length ? (
        <div className="columns-2 gap-3 md:columns-3 lg:columns-4">
          {result.list.map((l, i) => <GridCard key={l.id} link={l} index={i} />)}
        </div>
      ) : (
        <EmptyState
          icon={cat.icon}
          title={`Aucune ${cat.label.toLowerCase()} pour l'instant`}
          action={<Button icon="plus" onClick={onAdd}>Ajouter</Button>}
        />
      )}
      <RouterLink to={`/category/${cat.slug}`} className="flex items-center gap-2 self-start text-sm font-bold text-terracotta">
        <Icon name="compass" size={18} />
        Voir les {cat.plural.toLowerCase()} de la communauté
      </RouterLink>
      {editing && <TagSetEditor category={cat.key} onClose={() => setEditing(false)} />}
    </Page>
  );
}
