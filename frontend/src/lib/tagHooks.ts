import { useEffect, useState } from "react";
import * as api from "./api";
import { categoryMeta } from "./categories";
import type { CategoryKey } from "./types";

/** Couleur d'encre d'une catégorie (fond des puces cochées). */
export const inkVar = (category: CategoryKey) => `var(--color-${categoryMeta(category).ink.replace(/^text-/, "")})`;

/**
 * Suggestions du serveur (deux au plus) d'après le titre et la description,
 * relancées quand ils changent. Vides tant qu'il n'y a pas de titre.
 */
export function useTagSuggestions(category: CategoryKey, title: string, description = "", enabled = true): string[] {
  const [state, setState] = useState<{ q: string; keys: string[] }>({ q: "", keys: [] });
  const q = enabled && title.trim() ? `${category}\n${title.trim()}\n${description.trim()}` : "";
  useEffect(() => {
    if (!q) return;
    let alive = true;
    const t = setTimeout(() => {
      api.tagSets.suggest(category, title, description).then(
        (keys) => alive && setState({ q, keys }),
        () => alive && setState({ q, keys: [] }),
      );
    }, 400);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q, category, title, description]);
  return state.q === q && q ? state.keys : [];
}
