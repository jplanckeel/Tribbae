import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { shouldDismiss } from "../lib/sheetDrag";
import { IconButton } from "./ui";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Ton prune pour les écrans IA. */
  tone?: "sable" | "prune";
  wide?: boolean;
  footer?: ReactNode;
  /** En-tête personnalisé à la place du titre (le titre reste lu par les lecteurs d'écran). */
  header?: ReactNode;
  /** Hauteur fixe (parcours en plusieurs étapes : la feuille ne saute pas d'une étape à l'autre). */
  tall?: boolean;
}

// Pile des feuilles ouvertes : seule celle du dessus réagit au clavier.
const stack: object[] = [];

const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Feuille collée en bas (mobile) ; au-delà, c'est une fenêtre centrée. */
const isBottomSheet = () => window.matchMedia("(max-width: 639.98px)").matches;

/**
 * Sortie animée. Les écrans démontent la feuille dès qu'elle se ferme : on fait
 * descendre une copie inerte, retirée ensuite, sans rien changer chez eux.
 */
function playExit(root: HTMLElement, scrollTop: number) {
  const ghost = root.cloneNode(true) as HTMLElement;
  ghost.inert = true;
  ghost.setAttribute("aria-hidden", "true");
  ghost.dataset.sheetExit = "";
  ghost.style.pointerEvents = "none";
  // cloneNode ne copie pas ce qui a été tapé
  const fields = root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
  ghost.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea").forEach((f, i) => {
    if (f.type !== "file") f.value = fields[i].value;
  });
  const [veil, panel] = Array.from(ghost.children) as HTMLElement[];
  veil.style.animation = panel.style.animation = "none";
  document.body.append(ghost);
  const body = panel.querySelector("[data-sheet-body]");
  if (body) body.scrollTop = scrollTop;

  const calm = reducedMotion();
  const timing: KeyframeAnimationOptions = { duration: calm ? 120 : 220, easing: calm ? "ease-out" : "cubic-bezier(0.4, 0, 0.8, 0.4)", fill: "forwards" };
  veil.animate({ opacity: 0 }, timing);
  const end = calm ? { opacity: 0 } : isBottomSheet() ? { transform: "translateY(100%)" } : { transform: "translateY(16px)", opacity: 0 };
  const done = panel.animate(end, timing);
  done.onfinish = done.oncancel = () => ghost.remove();
}

/**
 * Feuille modale : glisse du bas sur mobile, fenêtre centrée sur grand écran.
 * Gère Échap, le clic sur le fond, le blocage du défilement et le focus. Sur
 * mobile, on la ferme aussi en tirant son en-tête vers le bas.
 */
export default function Sheet({ open, onClose, title, children, tone = "sable", wide, footer, header, tall }: SheetProps) {
  const ref = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollTop = useRef(0);
  const drag = useRef<{ id: number; y: number; at: number; dy: number; on: boolean } | null>(null);
  const titleId = useId();
  const close = useEffectEvent(() => onClose());

  useEffect(() => {
    if (!open) return;
    const token = {};
    stack.push(token);
    const previous = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const first = ref.current?.querySelector<HTMLElement>("input, textarea, select, button:not([data-close])");
    (first ?? ref.current)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== token) return;
      if (e.key === "Escape") close();
      if (e.key !== "Tab" || !ref.current) return;
      // Garde le focus dans la feuille
      const items = ref.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])',
      );
      if (items.length === 0) return;
      const firstEl = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      stack.splice(stack.indexOf(token), 1);
      if (stack.length === 0) document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!open || !root) return;
    scrollTop.current = 0;
    return () => {
      // Encore dans la page : simple répétition des effets par React en développement
      queueMicrotask(() => {
        if (!root.isConnected) playExit(root, scrollTop.current);
      });
    };
  }, [open]);

  if (!open) return null;

  // Tirer l'en-tête vers le bas : la feuille suit le doigt, puis se ferme ou remonte
  const onPointerDown = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0 || !isBottomSheet()) return;
    if ((e.target as Element).closest("input, textarea, select")) return;
    drag.current = { id: e.pointerId, y: e.clientY, at: e.timeStamp, dy: 0, on: false };
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !ref.current) return;
    d.dy = e.clientY - d.y;
    if (!d.on) {
      // Quelques pixels avant de prendre la main : un appui sur un bouton reste un appui
      if (d.dy < 6) return;
      d.on = true;
      d.at = e.timeStamp;
      e.currentTarget.setPointerCapture(e.pointerId);
      ref.current.style.animation = "none";
    }
    ref.current.style.transition = "none";
    ref.current.style.transform = `translateY(${Math.max(0, d.dy)}px)`;
  };
  const onPointerEnd = (e: PointerEvent) => {
    const d = drag.current;
    const panel = ref.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.on || !panel) return;
    const back = () => {
      panel.style.transition = reducedMotion() ? "none" : `transform 0.28s ${EASE}`;
      panel.style.transform = "";
    };
    if (e.type === "pointerup" && shouldDismiss(d.dy, e.timeStamp - d.at, panel.offsetHeight)) {
      onClose();
      // La fermeture peut être refusée (saisie à confirmer) : la feuille remonte
      window.setTimeout(() => panel.isConnected && back(), 80);
    } else back();
  };

  const surface = `transition-colors duration-300 ${tone === "prune" ? "bg-prune text-sable" : "surface-raised bg-sable text-ecorce"}`;
  return createPortal(
    <div ref={rootRef} className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <div aria-hidden="true" className="absolute inset-0 animate-fade-in bg-[rgba(42,22,18,0.45)]" onClick={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative flex max-h-[92dvh] w-full flex-col rounded-t-[30px] shadow-sheet outline-none animate-sheet-up sm:rounded-[30px] ${wide ? "sm:max-w-2xl" : "sm:max-w-lg"} ${tall ? "h-[min(720px,92dvh)]" : ""} ${surface}`}
      >
        <div
          className="flex flex-col max-sm:touch-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
        <span aria-hidden="true" className={`mx-auto mt-2.5 h-[5px] w-11 rounded-full sm:hidden ${tone === "prune" ? "bg-white/25" : "bg-dash"}`} />
        {header ? (
          <>
            <h2 id={titleId} className="sr-only">{title}</h2>
            {header}
          </>
        ) : (
        <div className="flex items-center justify-between gap-3 px-5 pt-3 pb-1 sm:px-6 sm:pt-5">
          <h2 id={titleId} className="font-display text-2xl font-extrabold tracking-[-0.4px]">{title}</h2>
          <IconButton
            data-close
            icon="close"
            label="Fermer"
            onClick={onClose}
            size={40}
            iconSize={20}
            className={tone === "prune" ? "bg-white/10 hover:bg-white/20" : "bg-sable-2 hover:bg-line"}
          />
        </div>
        )}
        </div>
        <div data-sheet-body onScroll={(e) => { if (e.target === e.currentTarget) scrollTop.current = e.currentTarget.scrollTop; }} className={`overflow-y-auto px-5 pt-3 pb-6 sm:px-6 ${tall ? "flex-1" : ""}`}>{children}</div>
        {footer && <div className="border-t border-line px-5 pt-4 pb-safe sm:px-6">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
