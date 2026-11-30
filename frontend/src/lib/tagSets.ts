// Tags par catégorie (maquette « Tags par catégorie »).
//
// Chaque catégorie arrive avec une liste de départ que la tribu peut modifier
// (serveur : internal/tags, collection tribe_tag_sets). Une idée garde des clés
// normalisées ; le libellé affiché vient de la liste de la tribu. Plus de « # »
// à l'écran : ce sont des étiquettes.
//
// Mêmes listes, même normalisation et mêmes cas de test que
// backend/internal/tags (tags_test.go) et composeApp/.../data/TagSets.kt
// (TagSetsTest) : les changer ensemble.

import type { CategoryKey, Link } from "./types";

export interface TagEntry {
  key: string;
  label: string;
  /** Plus proposé à l'ajout ni en filtre ; les idées le gardent. */
  hidden?: boolean;
  /** Compte qui l'a ajouté à la liste de la tribu (vide pour un tag de départ). */
  addedBy?: string;
}

export interface TagSet {
  category: CategoryKey;
  tags: TagEntry[];
  /** false : la liste de départ, jamais modifiée. */
  customized?: boolean;
  /** Reprise des anciens tags : rapprochés de la liste de départ, ajoutés. */
  importedMatched?: number;
  importedAdded?: number;
}

export const MAX_LABEL = 30;
const MAX_KEY = 40;

/** Tags de départ de chaque catégorie, dans l'ordre proposé (type, moment, lieu, envie). */
export const STARTER: Record<CategoryKey, string[]> = {
  LINK_CATEGORY_RECETTE: [
    "dessert", "plat", "goûter", "apéro", "entrée", "soupe", "salade", "petit-déjeuner",
    "rapide", "végé", "sans four", "batch cooking", "fête", "pique-nique", "avec les enfants", "de saison",
  ],
  LINK_CATEGORY_ACTIVITE: [
    "bricolage", "peinture", "pâte à modeler", "à la maison", "dehors", "jeux", "jeux d'eau", "nature",
    "sport", "musique", "cuisine", "science", "calme", "jour de pluie", "motricité", "sans écran",
  ],
  LINK_CATEGORY_EVENEMENT: [
    "parc", "aire de jeux", "musée", "spectacle", "cinéma", "ferme", "zoo", "fête",
    "marché", "piscine", "plage", "montagne", "restaurant", "balade", "vélo", "gratuit",
  ],
  LINK_CATEGORY_LIVRE: [
    "album", "imagier", "roman", "BD", "documentaire", "pour dormir", "premières lectures",
    "contes", "humour", "émotions", "animaux", "livre-jeu", "à écouter",
  ],
  LINK_CATEGORY_CADEAU: [
    "jouet", "jeu de société", "créatif", "livre", "peluche", "déguisement", "plein air",
    "musique", "puzzle", "construction", "expérience", "déco chambre", "fait main", "petit prix",
  ],
  LINK_CATEGORY_DECORATION: [
    "chambre", "salle de jeux", "Noël", "Halloween", "Pâques", "anniversaire", "fait main",
    "rangement", "mur", "lumières", "de saison", "à imprimer",
  ],
};

// Lettres accentuées ramenées à leur lettre de base (même table que le serveur)
const ACCENTS: Record<string, string> = {
  à: "a", â: "a", ä: "a", á: "a", ã: "a", å: "a", ç: "c",
  é: "e", è: "e", ê: "e", ë: "e", î: "i", ï: "i", í: "i", ì: "i",
  ô: "o", ö: "o", ó: "o", ò: "o", õ: "o", ù: "u", û: "u", ü: "u", ú: "u",
  ÿ: "y", ñ: "n", œ: "oe", æ: "ae", ß: "ss",
};

// Mots terminés par s ou x qui ne sont pas des pluriels
const INVARIABLE = new Set([
  "sans", "dans", "plus", "moins", "temps", "mois", "jus", "bois", "noix", "prix", "choix", "souris",
  "frais", "gris", "repas", "tapis", "ours", "puis", "depuis", "vers", "sous", "tres", "apres", "corps",
  "cours", "bras", "ananas", "matelas", "paris", "lilas", "velours", "anglais", "francais", "jamais", "toujours",
  "dehors", "fois", "parfois", "gras", "pois", "radis", "cassis", "mais", "avis", "puits", "tennis", "alors",
]);

function singular(w: string): string {
  if ([...w].length <= 3 || INVARIABLE.has(w)) return w;
  if (w.endsWith("eaux") || w.endsWith("eux")) return w.slice(0, -1);
  if (w.endsWith("aux")) return w.slice(0, -3) + "al";
  if (w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

/**
 * Clé d'un tag : minuscules, sans accents, mots séparés par des tirets,
 * pluriel simple retiré (« Jeux d'eau » → jeu-d-eau). Vide si rien ne reste.
 */
export function tagKey(s: string): string {
  const lower = [...s.toLowerCase()].map((c) => ACCENTS[c] ?? c).join("");
  const words: string[] = [];
  let w = "";
  for (const c of lower) {
    if (/[\p{L}\p{N}]/u.test(c)) w += c;
    else if (w) { words.push(singular(w)); w = ""; }
  }
  if (w) words.push(singular(w));
  let k = words.join("-");
  if ([...k].length > MAX_KEY) k = [...k].slice(0, MAX_KEY).join("").replace(/-+$/, "");
  return k;
}

/** Libellé d'un tag tapé à la main : sans « # », espaces resserrés, 30 caractères au plus. */
export function cleanLabel(s: string): string {
  let l = s.trim().replace(/^#+/, "").trim().split(/\s+/).filter(Boolean).join(" ");
  if ([...l].length > MAX_LABEL) l = [...l].slice(0, MAX_LABEL).join("").trim();
  return tagKey(l) ? l : "";
}

/** Liste de départ d'une catégorie. */
export function starterSet(category: CategoryKey): TagSet {
  return { category, tags: (STARTER[category] ?? []).map((label) => ({ key: tagKey(label), label })) };
}

/** Liste de la tribu pour une catégorie (celle de départ si elle n'est pas connue). */
export function setFor(sets: TagSet[] | undefined, category: CategoryKey): TagSet {
  return sets?.find((s) => s.category === category) ?? starterSet(category);
}

/** Libellé d'une clé : celui de la tribu, sinon celui de départ, sinon la clé sans tirets. */
export function tagLabel(sets: TagSet[] | undefined, category: CategoryKey, key: string): string {
  const own = setFor(sets, category).tags.find((t) => t.key === key);
  if (own) return own.label;
  const starter = (STARTER[category] ?? []).find((l) => tagKey(l) === key);
  return starter ?? key.replaceAll("-", " ");
}

/**
 * Puces proposées à l'ajout d'une idée : les tags visibles de la liste, les
 * plus utilisés dans la catégorie en tête (à égalité, l'ordre de la tribu),
 * puis les tags cochés qui n'y sont pas (masqués, d'une autre tribu).
 */
export function pickerTags(set: TagSet, links: Pick<Link, "category" | "tags">[], chosen: string[] = []): TagEntry[] {
  const use = new Map<string, number>();
  for (const l of links) if (l.category === set.category) for (const t of l.tags ?? []) use.set(t, (use.get(t) ?? 0) + 1);
  const visible = set.tags
    .map((t, i) => ({ t, i }))
    .filter(({ t }) => !t.hidden)
    .sort((a, b) => (use.get(b.t.key) ?? 0) - (use.get(a.t.key) ?? 0) || a.i - b.i)
    .map(({ t }) => t);
  const extra = chosen
    .filter((k) => !visible.some((t) => t.key === k))
    .map((k) => set.tags.find((t) => t.key === k) ?? { key: k, label: k.replaceAll("-", " ") });
  return [...visible, ...extra];
}

/** Coche ou décoche une clé. */
export function toggleTag(chosen: string[], key: string): string[] {
  return chosen.includes(key) ? chosen.filter((k) => k !== key) : [...chosen, key];
}

/**
 * Tags affichés à l'ajout : tant qu'on n'y a pas touché, les suggestions
 * (deux au plus, d'après le titre) sont cochées d'office en plus des tags choisis.
 */
export function withSuggested(tags: string[], suggested: string[], touched: boolean): string[] {
  if (touched) return tags;
  const keys = tags.map(tagKey);
  return [...tags, ...suggested.filter((k) => !keys.includes(k))];
}

/** Changement de catégorie : un tag coché qui existe aussi dans la nouvelle liste reste coché. */
export function carryTags(chosen: string[], next: TagSet): string[] {
  return chosen.filter((k) => next.tags.some((t) => t.key === k && !t.hidden));
}

/** « Autre » : clé du tag tapé, ou "" s'il ne contient rien d'utile. */
export function otherTagKey(typed: string): string {
  return tagKey(cleanLabel(typed));
}

// ── Filtrer ────────────────────────────────────────────────────────────

export interface TagChip {
  /** « catégorie|clé » : un même mot dans deux catégories fait deux tags. */
  id: string;
  category: CategoryKey;
  key: string;
  label: string;
  /** Idées qui resteraient en ajoutant ce tag (celles affichées s'il est déjà choisi). */
  count: number;
  active: boolean;
}

export interface TagFilterResult<L> {
  /** Idées qui portent tous les tags choisis. */
  list: L[];
  /** Puces de la ligne de filtres, dans l'ordre à afficher. */
  chips: TagChip[];
  /** Tags choisis encore valables (un tag absent de ces idées est oublié). */
  active: string[];
  /** Les idées mêlent plusieurs catégories (dossier) : puces avec leur petit carré. */
  mixed: boolean;
}

export const chipId = (category: CategoryKey, key: string) => `${category}|${key}`;

/**
 * Ligne de tags d'une catégorie ou d'un dossier. Plusieurs tags choisis = les
 * idées qui les ont tous. Seuls les tags présents apparaissent ; un tag qui ne
 * laisserait aucune idée disparaît. Une seule catégorie : ordre de la tribu ;
 * plusieurs : les plus présents d'abord. Les tags masqués n'y sont pas.
 */
export function tagFilter<L extends Pick<Link, "category" | "tags">>(
  links: L[],
  selected: string[],
  sets?: TagSet[],
): TagFilterResult<L> {
  const has = (l: L, id: string) => {
    const [cat, key] = id.split("|");
    return l.category === cat && (l.tags ?? []).includes(key);
  };
  const present = new Set<string>();
  for (const l of links) for (const t of l.tags ?? []) present.add(chipId(l.category, t));
  const active = selected.filter((id) => present.has(id));
  const list = links.filter((l) => active.every((id) => has(l, id)));
  const categories = [...new Set(links.map((l) => l.category))];
  const mixed = categories.length > 1;

  const counts = new Map<string, number>();
  for (const l of list) for (const t of l.tags ?? []) {
    const id = chipId(l.category, t);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const rank = (cat: CategoryKey, key: string) => {
    const i = setFor(sets, cat).tags.findIndex((t) => t.key === key);
    return i < 0 ? Number.MAX_SAFE_INTEGER : i;
  };
  const hidden = (cat: CategoryKey, key: string) => !!setFor(sets, cat).tags.find((t) => t.key === key)?.hidden;
  const chips: TagChip[] = [];
  for (const id of present) {
    const [cat, key] = id.split("|") as [CategoryKey, string];
    const on = active.includes(id);
    const count = on ? list.length : counts.get(id) ?? 0;
    if (!on && (count === 0 || hidden(cat, key))) continue;
    chips.push({ id, category: cat, key, label: tagLabel(sets, cat, key), count, active: on });
  }
  chips.sort((a, b) =>
    mixed
      ? b.count - a.count || rank(a.category, a.key) - rank(b.category, b.key) || a.label.localeCompare(b.label, "fr")
      : rank(a.category, a.key) - rank(b.category, b.key) || a.label.localeCompare(b.label, "fr"),
  );
  return { list, chips, active, mixed };
}

/** Idées sans tag, des plus récentes aux plus anciennes (« Les ranger »). */
export function untagged<L extends Pick<Link, "tags">>(links: L[]): L[] {
  return links.filter((l) => !(l.tags ?? []).length);
}

/**
 * Message du premier passage après la reprise des anciens tags, ou null s'il
 * n'y a rien eu à reprendre. « 14 tags retrouvés, 3 ajoutés. 23 idées sans
 * tag : les ranger en 2 minutes ? »
 */
export function importMessage(sets: TagSet[], untaggedCount: number): string | null {
  const matched = sets.reduce((n, s) => n + (s.importedMatched ?? 0), 0);
  const added = sets.reduce((n, s) => n + (s.importedAdded ?? 0), 0);
  if (!matched && !added) return null;
  const parts = [
    matched ? `${matched} tag${matched > 1 ? "s" : ""} retrouvé${matched > 1 ? "s" : ""}` : "",
    added ? `${added} ajouté${added > 1 ? "s" : ""}` : "",
  ].filter(Boolean);
  let msg = parts.join(", ") + ".";
  msg = msg.charAt(0).toUpperCase() + msg.slice(1);
  if (untaggedCount > 0) {
    const minutes = Math.max(1, Math.ceil(untaggedCount / 12));
    msg += ` ${untaggedCount} idée${untaggedCount > 1 ? "s" : ""} sans tag : les ranger en ${minutes} minute${minutes > 1 ? "s" : ""} ?`;
  }
  return msg;
}
