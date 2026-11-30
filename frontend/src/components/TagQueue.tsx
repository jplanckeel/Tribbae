import { useState } from "react";
import * as api from "../lib/api";
import { categoryMeta } from "../lib/categories";
import { useMyData } from "../lib/data";
import { byRecent, toInput } from "../lib/links";
import { useTagSuggestions } from "../lib/tagHooks";
import { importMessage, setFor, untagged, withSuggested } from "../lib/tagSets";
import type { Link } from "../lib/types";
import { useFeedback } from "./feedback";
import Icon from "./Icon";
import Sheet from "./Sheet";
import { TagPicker } from "./Tags";
import { Button, IconButton } from "./ui";

const SEEN = "tribbae.tagsImportSeen";

function seen(): boolean {
  try {
    return localStorage.getItem(SEEN) === "1";
  } catch {
    return false;
  }
}

/**
 * Premier passage après la reprise des anciens tags : « Vos tags sont rangés
 * par catégorie », et « Les ranger » pour les idées encore sans tag.
 */
export function TagsImportBanner() {
  const { links, tagSets, isTribePeer } = useMyData();
  const [hidden, setHidden] = useState(seen);
  const [queue, setQueue] = useState(false);
  const todo = untagged(links.filter((l) => isTribePeer(l.ownerId)));
  const message = importMessage(tagSets, todo.length);
  const close = () => {
    setHidden(true);
    try {
      localStorage.setItem(SEEN, "1");
    } catch {
      // Navigation privée : le bandeau reviendra
    }
  };
  if (hidden || !message) return queue ? <TagQueue onClose={() => setQueue(false)} /> : null;
  return (
    <>
      <div className="flex items-center gap-3 rounded-[18px] bg-soleil p-3.5 text-ecorce">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-white/80">
          <Icon name="sparkles" size={20} className="text-terracotta-dark" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <b className="text-sm">Vos tags sont rangés par catégorie</b>
          <span className="text-xs leading-[17px] text-miel-ink">{message}</span>
          {todo.length > 0 && (
            <button type="button" onClick={() => { setQueue(true); close(); }} className="self-start text-[13px] font-bold text-terracotta-dark">
              Les ranger
            </button>
          )}
        </span>
        <IconButton icon="close" label="Fermer" onClick={close} size={36} iconSize={18} className="self-start hover:bg-white/50" />
      </div>
      {queue && <TagQueue onClose={() => setQueue(false)} />}
    </>
  );
}

/**
 * « Les ranger » : les idées sans tag de la tribu, une par une, avec leurs
 * puces et leurs suggestions déjà cochées. À monter seulement ouverte.
 */
export default function TagQueue({ onClose }: { onClose: () => void }) {
  const { links, isTribePeer } = useMyData();
  // La liste est figée à l'ouverture : une idée rangée ne la décale pas
  const [ids] = useState(() => untagged(links.filter((l) => isTribePeer(l.ownerId))).sort(byRecent).map((l) => l.id));
  const [index, setIndex] = useState(0);
  const [saved, setSaved] = useState(0);
  const link = links.find((l) => l.id === ids[index]);
  const next = (didSave: boolean) => {
    if (didSave) setSaved((n) => n + 1);
    setIndex((i) => i + 1);
  };
  return (
    <Sheet open onClose={onClose} title="Ranger avec des tags" tall>
      {link ? (
        <QueueItem key={link.id} link={link} position={`${index + 1} sur ${ids.length}`} onNext={next} />
      ) : (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <Icon name="check" size={40} className="text-recette-ic" />
          <b className="font-display text-xl">C'est rangé !</b>
          <span className="text-sm text-sec">{saved ? `${saved} idée${saved > 1 ? "s" : ""} avec des tags.` : "Rien n'a changé."}</span>
          <Button onClick={onClose}>Fermer</Button>
        </div>
      )}
    </Sheet>
  );
}

function QueueItem({ link, position, onNext }: { link: Link; position: string; onNext: (saved: boolean) => void }) {
  const { upsertLink, tagSets, reloadTagSets } = useMyData();
  const { toast } = useFeedback();
  const cat = categoryMeta(link.category);
  const [tags, setTags] = useState<string[]>([]);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const suggested = useTagSuggestions(link.category, link.title, link.description ?? "");
  const shown = withSuggested(tags, suggested, touched);
  const validate = async () => {
    if (!shown.length) return onNext(false);
    setSaving(true);
    try {
      upsertLink(await api.links.update(link.id, { ...toInput(link), tags: shown }));
      if (shown.some((t) => !setFor(tagSets, link.category).tags.some((x) => x.key === t))) void reloadTagSets();
      onNext(true);
    } catch (e) {
      toast((e as Error).message, "error");
      setSaving(false);
    }
  };
  return (
    <div className="flex h-full flex-col gap-4">
      <span className="text-xs font-bold tracking-[0.6px] text-sec uppercase">{position}</span>
      <div className="flex items-center gap-3">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ${cat.bg} ${cat.ic}`}><Icon name={cat.icon} size={22} /></span>
        <span className="flex min-w-0 flex-col">
          <b className="truncate text-[17px]">{link.title}</b>
          <span className="text-xs text-sec">{cat.label}</span>
        </span>
      </div>
      <TagPicker category={link.category} value={shown} suggested={suggested} onChange={(t) => { setTouched(true); setTags(t); }} />
      <div className="mt-auto flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={() => onNext(false)} disabled={saving}>Passer</Button>
        <Button className="flex-1" icon="check" onClick={validate} loading={saving}>Valider</Button>
      </div>
    </div>
  );
}
