import { useEffect, useMemo, useRef, useState } from "react";
import * as api from "../lib/api";
import { Link as RouterLink } from "react-router";
import { categoryMeta } from "../lib/categories";
import { useMyData } from "../lib/data";
import { plural } from "../lib/format";
import { toInput } from "../lib/links";
import { inkVar, useTagSuggestions } from "../lib/tagHooks";
import {
  cleanLabel, MAX_LABEL, otherTagKey, pickerTags, setFor, tagKey, tagLabel, toggleTag,
  withSuggested, type TagChip, type TagFilterResult,
} from "../lib/tagSets";
import type { CategoryKey, Link } from "../lib/types";
import { useFeedback } from "./feedback";
import Icon from "./Icon";
import Sheet from "./Sheet";
import { Button } from "./ui";

// Tags par catégorie (maquette « Tags par catégorie ») : une liste toute prête
// par catégorie, un toucher pour poser, un toucher pour filtrer. Pas de « # ».

/** Au plus 10 tags par idée (limite du serveur). */
const MAX_TAGS = 10;
/** Puces montrées avant « Plus » à l'ajout. */
const FIRST_CHIPS = 8;

const idleChip = "bg-card text-ecorce shadow-[inset_0_0_0_1.5px_var(--color-line-2)]";

/**
 * Bloc de puces pour poser des tags : à l'ajout, dans le formulaire complet et
 * depuis la fiche. [value] mêle des clés et, pour « Autre », des libellés tapés
 * (le serveur les normalise et les ajoute à la liste de la tribu).
 */
export function TagPicker({ category, value, onChange, suggested = [], framed = true }: {
  category: CategoryKey;
  value: string[];
  onChange: (tags: string[]) => void;
  /** Clés suggérées d'après le titre : petite étincelle. */
  suggested?: string[];
  framed?: boolean;
}) {
  const { links, tagSets } = useMyData();
  const cat = categoryMeta(category);
  const set = setFor(tagSets, category);
  const keys = value.map(tagKey);
  const [all, setAll] = useState(false);
  const [other, setOther] = useState<string | null>(null);
  const otherInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (other !== null) otherInput.current?.focus();
  }, [other]);

  const chips = pickerTags(set, links, keys);
  const shown = all ? chips : chips.filter((t, i) => i < FIRST_CHIPS || keys.includes(t.key));
  const label = (k: string) => set.tags.find((t) => t.key === k)?.label ?? value.find((v) => tagKey(v) === k) ?? k.replaceAll("-", " ");
  const toggle = (k: string) => {
    if (!keys.includes(k) && keys.length >= MAX_TAGS) return;
    const next = toggleTag(keys, k);
    // Garde la forme reçue (libellé « Autre ») pour les tags restés cochés
    onChange(next.map((key) => value.find((v) => tagKey(v) === key) ?? key));
  };
  const addOther = () => {
    const text = (other ?? "").trim();
    const k = otherTagKey(text);
    setOther(null);
    if (!k || keys.includes(k) || keys.length >= MAX_TAGS) return;
    // Déjà dans la liste (même masqué) : on coche ce tag-là
    onChange([...value, set.tags.some((t) => t.key === k) ? k : cleanLabel(text)]);
  };
  const sparkled = suggested.filter((k) => keys.includes(k));

  const body = (
    <>
      <span className="flex items-baseline justify-between">
        <b className="text-sm">Tags <span style={{ color: inkVar(category) }}>· {cat.label}</span></b>
        <span className="text-xs text-muted">{keys.length ? plural(keys.length, "choisi", "choisis") : "Aucun"}</span>
      </span>
      {sparkled.length > 0 && (
        <span className="flex items-center gap-1.5 text-xs text-sec">
          <Icon name="sparkle" size={13} className="text-link" />
          Suggérés d'après le titre, déjà cochés.
        </span>
      )}
      <div role="group" aria-label={`Tags ${cat.label.toLowerCase()}`} className="flex flex-wrap items-center gap-1.5">
        {shown.map((t) => {
          const on = keys.includes(t.key);
          return (
            <button
              key={t.key}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(t.key)}
              className={`hit inline-flex h-9 items-center gap-1.5 rounded-xl text-[13px] font-semibold whitespace-nowrap transition-colors ${on ? "pr-3 pl-2 text-white" : `px-3 ${idleChip}`}`}
              style={on ? { background: inkVar(category) } : undefined}
            >
              {on && <Icon name="check" size={15} />}
              {on ? label(t.key) : t.label}
              {on && suggested.includes(t.key) && <Icon name="sparkle" size={12} aria-label="suggéré" />}
            </button>
          );
        })}
        {!all && chips.length > shown.length && (
          <button type="button" onClick={() => setAll(true)} className={`hit h-9 rounded-xl px-3 text-[13px] font-semibold ${idleChip}`}>
            +{chips.length - shown.length}
          </button>
        )}
        {other === null ? (
          <button
            type="button"
            onClick={() => setOther("")}
            className="hit inline-flex h-9 items-center gap-1 rounded-xl border-2 border-dashed border-dash pr-3 pl-2 text-[13px] font-bold text-terracotta-dark"
          >
            <Icon name="plus" size={15} />
            Autre
          </button>
        ) : (
          <span className="inline-flex h-9 items-center gap-1 rounded-xl border-2 border-dashed border-dash pr-1 pl-2.5">
            <input
              ref={otherInput}
              aria-label="Nouveau tag"
              maxLength={MAX_LABEL}
              value={other}
              onChange={(e) => setOther(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); addOther(); }
                if (e.key === "Escape") { e.stopPropagation(); setOther(null); }
              }}
              onBlur={addOther}
              placeholder="saint-martin…"
              className="w-32 bg-transparent text-[13px] font-semibold outline-none"
            />
          </span>
        )}
      </div>
    </>
  );
  return framed ? <div className="flex flex-col gap-2.5 rounded-[20px] bg-card p-3.5 shadow-soft">{body}</div> : <div className="flex flex-col gap-2.5">{body}</div>;
}

/**
 * Ligne de tags sous le titre d'une catégorie ou d'un dossier : « Toutes »,
 * les tags présents avec leur nombre, le crayon. Plusieurs tags = les idées
 * qui les ont tous.
 */
export function TagFilterRow<L extends Link>({ result, onToggle, onClear, allLabel = "Toutes", noun, onEdit }: {
  result: TagFilterResult<L>;
  onToggle: (chip: TagChip) => void;
  onClear: () => void;
  allLabel?: string;
  /** « recettes », « idées »… pour le résumé du filtre actif. */
  noun: [string, string];
  onEdit?: () => void;
}) {
  const { chips, list, active, mixed } = result;
  if (!chips.length) return null;
  const on = chips.filter((c) => c.active);
  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label="Filtrer par tags" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        <button
          type="button"
          aria-pressed={!active.length}
          onClick={onClear}
          className={`hit h-9 shrink-0 rounded-xl px-3 text-[13px] whitespace-nowrap ${!active.length ? "bg-ecorce font-bold text-sable" : `font-semibold ${idleChip}`}`}
        >
          {allLabel}
        </button>
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={c.active}
            onClick={() => onToggle(c)}
            className={`hit inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl text-[13px] font-semibold whitespace-nowrap ${c.active ? "pr-3 pl-2 text-white" : `px-3 ${idleChip}`}`}
            style={c.active ? { background: inkVar(c.category) } : undefined}
          >
            {c.active && <Icon name="check" size={15} />}
            {mixed && !c.active && <span aria-hidden="true" className="h-2 w-2 rounded-[2px]" style={{ background: categoryMeta(c.category).solid }} />}
            {c.label}
            {!c.active && <span className="font-medium opacity-65">{c.count.toLocaleString("fr-FR")}</span>}
          </button>
        ))}
        {onEdit && (
          <button type="button" onClick={onEdit} aria-label="Modifier les tags" className="hit flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sable-2 text-sec hover:text-ecorce">
            <Icon name="pencil" size={16} />
          </button>
        )}
      </div>
      {on.length > 0 && (
        <span className="flex items-baseline justify-between gap-3">
          <b className="text-sm">{plural(list.length, noun[0], noun[1])} {on.map((c) => c.label).join(" + ")}</b>
          <button type="button" onClick={onClear} className="shrink-0 text-[13px] font-bold text-terracotta-dark">Effacer</button>
        </span>
      )}
    </div>
  );
}

/**
 * Tags d'une idée sur sa fiche. Pour une idée de la tribu, un toucher ouvre la
 * catégorie filtrée sur ce tag ; [onEdit] ouvre la feuille de puces.
 */
export function IdeaTags({ link, onEdit, linked = true }: { link: Link; onEdit?: () => void; linked?: boolean }) {
  const { tagSets } = useMyData();
  const cat = categoryMeta(link.category);
  const keys = useMemo(() => [...new Set((link.tags ?? []).map(tagKey).filter(Boolean))], [link.tags]);
  if (!keys.length && !onEdit) return null;
  return (
    <section className="flex flex-col gap-2.5 rounded-[20px] bg-card p-3.5 shadow-soft">
      <span className="flex items-center justify-between">
        <b className="text-sm">Tags</b>
        {onEdit && (
          <button type="button" onClick={onEdit} className="flex items-center gap-1.5 text-[13px] font-bold text-terracotta-dark">
            <Icon name="pencil" size={14} />
            {keys.length ? "Modifier" : "Ajouter"}
          </button>
        )}
      </span>
      {keys.length ? (
        <div className="flex flex-wrap gap-1.5">
          {keys.map((k) => {
            const cls = `inline-flex h-[30px] items-center rounded-[10px] px-2.5 text-[13px] font-semibold ${cat.bg} ${cat.ink}`;
            return linked ? (
              <RouterLink key={k} to={`/mes-idees?cat=${cat.slug}&tag=${encodeURIComponent(k)}`} className={cls}>
                {tagLabel(tagSets, link.category, k)}
              </RouterLink>
            ) : (
              <span key={k} className={cls}>{tagLabel(tagSets, link.category, k)}</span>
            );
          })}
        </div>
      ) : (
        <span className="text-[13px] text-sec">Des tags pour la retrouver d'un geste dans les {cat.plural.toLowerCase()}.</span>
      )}
    </section>
  );
}

/**
 * Feuille « Tags » d'une idée : la même liste de puces qu'à l'ajout (depuis la
 * fiche, ou pour ranger vite une idée ancienne). À monter seulement ouverte.
 */
export function IdeaTagsSheet({ link, onClose, onSaved }: { link: Link; onClose: () => void; onSaved: (l: Link) => void }) {
  const { tagSets, reloadTagSets } = useMyData();
  const { toast } = useFeedback();
  const [tags, setTags] = useState<string[]>(link.tags ?? []);
  const [touched, setTouched] = useState(!!link.tags?.length);
  const [saving, setSaving] = useState(false);
  const suggested = useTagSuggestions(link.category, link.title, link.description ?? "", !link.tags?.length);
  const shown = withSuggested(tags, suggested, touched);
  const save = async () => {
    setSaving(true);
    try {
      const saved = await api.links.update(link.id, { ...toInput(link), tags: shown });
      onSaved(saved);
      if (shown.some((t) => !setFor(tagSets, link.category).tags.some((x) => x.key === t))) void reloadTagSets();
      onClose();
    } catch (e) {
      toast((e as Error).message, "error");
      setSaving(false);
    }
  };
  return (
    <Sheet open onClose={onClose} title="Tags" footer={<Button className="w-full" onClick={save} disabled={saving}>{saving ? "Enregistrement…" : "Enregistrer"}</Button>}>
      <div className="flex flex-col gap-3">
        <span className="truncate text-sm font-semibold text-sec">{link.title}</span>
        <TagPicker category={link.category} value={shown} suggested={suggested} framed={false} onChange={(t) => { setTouched(true); setTags(t); }} />
      </div>
    </Sheet>
  );
}
