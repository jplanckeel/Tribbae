// Fermer une feuille en la tirant (components/Sheet.tsx). Sur Android, c'est
// ModalBottomSheet qui en décide.

/** Vitesse (px/ms) d'un geste vif vers le bas, qui ferme même sur une courte distance. */
const FLICK = 0.5;
const MIN_FLICK = 24;

/** Relâchée après `dy` px en `ms` : la feuille (haute de `height`) se ferme-t-elle ? */
export function shouldDismiss(dy: number, ms: number, height: number): boolean {
  if (dy <= 0) return false;
  if (dy >= Math.min(140, height / 3)) return true;
  return dy >= MIN_FLICK && dy / Math.max(ms, 1) >= FLICK;
}
