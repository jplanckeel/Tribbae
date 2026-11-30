import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import * as api from "../lib/api";
import { categoryMeta, CATEGORIES } from "../lib/categories";
import { useMyData } from "../lib/data";
import { plural } from "../lib/format";
import { useSession } from "../lib/session";
import { cleanLabel, MAX_LABEL, setFor, tagKey, type TagEntry } from "../lib/tagSets";
import type { CategoryKey } from "../lib/types";
import { useFeedback } from "./feedback";
import Icon from "./Icon";
import Sheet from "./Sheet";
import { Button, IconButton, MenuItem } from "./ui";

/**
 * « Tags des recettes » : renommer (sur toutes les idées de la tribu ; vers un
 * tag qui existe, proposer de les réunir), masquer, réordonner, ajouter, et
 * revenir aux tags de départ. À monter seulement ouverte.
 */
export default function TagSetEditor({ category, onClose }: { category: CategoryKey; onClose: () => void }) {
  const { tagSets, setTagSet, links, tribe, reload } = useMyData();
  const session = useSession();
  const { toast, confirm } = useFeedback();
  const cat = categoryMeta(category);
  const list = setFor(tagSets, category).tags;
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState("");
  const [menu, setMenu] = useState(false);
  const noun = cat.label.toLowerCase();
  const nouns = cat.plural.toLowerCase();

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of links) if (l.category === category) for (const t of l.tags ?? []) m.set(t, (m.get(t) ?? 0) + 1);
    return m;
  }, [links, category]);
  const nameOf = (id?: string) => {
    if (!id) return "";
    if (id === session?.userId) return "vous";
    return tribe?.members?.find((m) => m.userId === id)?.displayName ?? "";
  };

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };
  const save = (next: TagEntry[]) => run(async () => setTagSet(await api.tagSets.update(category, next)));

  const rename = (t: TagEntry) => {
    const label = cleanLabel(draft);
    setEditing(null);
    if (!label || label === t.label) return;
    const to = tagKey(label);
    const existing = list.find((x) => x.key === to && x.key !== t.key);
    void run(async () => {
      if (existing && !(await confirm({
        title: `Réunir « ${t.label} » et « ${existing.label} » ?`,
        text: `Les ${nouns} tagguées « ${t.label} » prendront le tag « ${existing.label} ».`,
        confirmLabel: "Réunir",
      }))) return;
      const r = await api.tagSets.rename(category, t.key, label);
      setTagSet(r.set);
      // Les idées de la tribu ont changé de tag
      if (r.updatedLinks) reload();
    });
  };

  const add = () => {
    const label = cleanLabel(adding);
    setAdding("");
    if (!label) return;
    const k = tagKey(label);
    const known = list.find((t) => t.key === k);
    if (known && !known.hidden) return toast(`« ${known.label} » est déjà dans la liste`);
    void save(known ? list.map((t) => (t.key === k ? { ...t, hidden: false } : t)) : [...list, { key: "", label }]);
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= list.length || from === to) return;
    const next = [...list];
    const [t] = next.splice(from, 1);
    next.splice(to, 0, t);
    void save(next);
  };

  // Glisser par la poignée (souris et doigt) ; les flèches du clavier aussi
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const target = (y: number) => {
    let to = 0;
    rows.current.forEach((r, i) => {
      if (r && y > r.getBoundingClientRect().top + r.offsetHeight / 2) to = i;
    });
    return to;
  };
  const onGripDown = (i: number) => (e: PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ from: i, to: i });
  };
  const onGripMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (drag) setDrag({ ...drag, to: target(e.clientY) });
  };
  const onGripUp = () => {
    if (drag) move(drag.from, drag.to);
    setDrag(null);
  };
  const onGripKey = (i: number) => (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowUp") { e.preventDefault(); move(i, i - 1); }
    if (e.key === "ArrowDown") { e.preventDefault(); move(i, i + 1); }
  };

  const reset = () => {
    setMenu(false);
    void run(async () => {
      if (!(await confirm({
        title: "Revenir aux tags de départ ?",
        text: `La liste des ${nouns} redevient celle proposée au départ. Les idées gardent leurs tags.`,
        confirmLabel: "Revenir aux tags de départ",
      }))) return;
      setTagSet(await api.tagSets.reset(category));
    });
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={`Tags des ${nouns}`}
      header={
        <div className="flex items-center justify-between gap-3 px-5 pt-3 pb-1 sm:px-6 sm:pt-5">
          <h2 aria-hidden="true" className="font-display text-2xl font-extrabold tracking-[-0.4px]">Tags des {nouns}</h2>
          <span className="flex gap-2">
            <IconButton icon="dots" label="Plus d'options" onClick={() => setMenu((m) => !m)} size={40} iconSize={20} className="bg-sable-2 hover:bg-line" aria-expanded={menu} />
            <IconButton data-close icon="close" label="Fermer" onClick={onClose} size={40} iconSize={20} className="bg-sable-2 hover:bg-line" />
          </span>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        {menu && <MenuItem icon="refresh" label="Revenir aux tags de départ" onClick={reset} />}
        <p className="text-[13px] text-sec">L'ordre est celui des puces à l'ajout et dans les filtres. Masquer un tag le retire des propositions ; les idées le gardent.</p>
        <ul aria-busy={busy} className="overflow-hidden rounded-[20px] bg-card shadow-soft">
          {list.map((t, i) => {
            const n = counts.get(t.key) ?? 0;
            const by = nameOf(t.addedBy);
            const sub = t.hidden ? "Masqué" : [n ? plural(n, noun, nouns) : `Aucune ${noun}`, by && `ajouté par ${by}`].filter(Boolean).join(" · ");
            const moving = drag && drag.from === i;
            return (
              <li
                key={t.key}
                ref={(el) => { rows.current[i] = el; }}
                className={`flex min-h-[50px] items-center gap-2.5 pr-1.5 pl-1.5 ${i ? "border-t border-sable-2" : ""} ${t.hidden ? "opacity-55" : ""} ${moving ? "bg-sable-2" : ""} ${drag && drag.to === i && !moving ? "shadow-[inset_0_2px_0_var(--color-terracotta)]" : ""}`}
              >
                <button
                  type="button"
                  aria-label={`Déplacer « ${t.label} » (flèches haut et bas)`}
                  onPointerDown={onGripDown(i)}
                  onPointerMove={onGripMove}
                  onPointerUp={onGripUp}
                  onPointerCancel={() => setDrag(null)}
                  onKeyDown={onGripKey(i)}
                  disabled={busy}
                  className="flex h-11 w-9 shrink-0 cursor-grab touch-none items-center justify-center text-muted active:cursor-grabbing"
                >
                  <Icon name="grip" size={18} />
                </button>
                {editing === t.key ? (
                  <input
                    autoFocus
                    aria-label={`Nouveau nom de « ${t.label} »`}
                    maxLength={MAX_LABEL}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { e.preventDefault(); rename(t); }
                      if (e.key === "Escape") { e.stopPropagation(); setEditing(null); }
                    }}
                    onBlur={() => rename(t)}
                    className="h-10 min-w-0 flex-1 rounded-xl bg-sable px-3 text-sm font-bold outline-none focus:shadow-[inset_0_0_0_1.5px_var(--color-terracotta)]"
                  />
                ) : (
                  <span className="flex min-w-0 flex-1 flex-col gap-px">
                    <b className="truncate text-sm">{t.label}</b>
                    <span className="truncate text-xs text-muted">{sub}</span>
                  </span>
                )}
                <IconButton icon="pencil" label={`Renommer « ${t.label} »`} size={36} iconSize={17} disabled={busy} onClick={() => { setEditing(t.key); setDraft(t.label); }} className="text-sec hover:bg-sable-2" />
                <IconButton
                  icon={t.hidden ? "eyeOff" : "eye"}
                  label={t.hidden ? `Remontrer « ${t.label} »` : `Masquer « ${t.label} »`}
                  aria-pressed={!!t.hidden}
                  size={36}
                  iconSize={17}
                  disabled={busy}
                  onClick={() => void save(list.map((x) => (x.key === t.key ? { ...x, hidden: !x.hidden } : x)))}
                  className="text-sec hover:bg-sable-2"
                />
              </li>
            );
          })}
        </ul>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}>
          <input
            aria-label="Nouveau tag"
            maxLength={MAX_LABEL}
            value={adding}
            onChange={(e) => setAdding(e.target.value)}
            placeholder={`Un tag pour les ${nouns}…`}
            className="h-11 min-w-0 flex-1 rounded-medium bg-card px-3.5 text-[15px] shadow-[inset_0_0_0_1.5px_var(--color-line-2)] outline-none placeholder:text-muted focus:shadow-[inset_0_0_0_1.5px_var(--color-terracotta)]"
          />
          <Button size="sm" icon="plus" type="submit" disabled={busy || !cleanLabel(adding)} className="h-11">Ajouter</Button>
        </form>
      </div>
    </Sheet>
  );
}

/** Réglages › La tribu › Tags : une catégorie à choisir, puis sa liste. À monter seulement ouverte. */
export function TagSetsSheet({ onClose }: { onClose: () => void }) {
  const [category, setCategory] = useState<CategoryKey | null>(null);
  const { tagSets } = useMyData();
  if (category) return <TagSetEditor category={category} onClose={() => setCategory(null)} />;
  return (
    <Sheet open onClose={onClose} title="Tags">
      <div className="flex flex-col gap-2">
        <p className="text-[13px] text-sec">Chaque catégorie a sa liste de tags, la même pour toute la tribu.</p>
        {CATEGORIES.map((c) => {
          const tags = setFor(tagSets, c.key).tags.filter((t) => !t.hidden);
          return (
            <button key={c.key} type="button" onClick={() => setCategory(c.key)} className="flex items-center gap-3 rounded-medium bg-card px-3.5 py-3 text-left transition-colors hover:bg-sable-2">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] ${c.bg} ${c.ic}`}><Icon name={c.icon} size={20} /></span>
              <span className="flex min-w-0 flex-1 flex-col">
                <b className="text-[15px]">{c.plural}</b>
                <span className="truncate text-xs text-sec">{tags.slice(0, 5).map((t) => t.label).join(", ")}{tags.length > 5 ? "…" : ""}</span>
              </span>
              <Icon name="chevronRight" size={18} className="text-muted" />
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
