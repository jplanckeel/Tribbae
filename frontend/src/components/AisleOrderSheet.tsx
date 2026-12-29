import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type Modifier,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRef } from "react";
import { AISLES, aisleName, aisleOrder, type AisleId } from "../lib/shopping";
import Icon, { type IconName } from "./Icon";
import Sheet from "./Sheet";
import { Button } from "./ui";

type AisleLook = Record<AisleId, { icon: IconName; tone: string }>;

interface AisleOrderSheetProps {
  /** Ordre de la tribu (vide : celui de départ). */
  order: string[];
  look: AisleLook;
  /** Nouvel ordre complet ; vide pour revenir à celui de départ. */
  onChange: (order: AisleId[]) => void;
  onClose: () => void;
}

// La ligne ne quitte pas sa colonne
const vertical: Modifier = ({ transform }) => ({ ...transform, x: 0 });

/**
 * « L'ordre des rayons » : ranger les rayons comme dans son magasin, pour toute
 * la tribu. On glisse par la poignée, ou au clavier (Espace, flèches, Espace).
 * Pendant Android : AisleOrderSheet dans ui/AisleOrder.kt.
 */
export default function AisleOrderSheet({ order, look, onChange, onClose }: AisleOrderSheetProps) {
  const ids = aisleOrder(order);
  const custom = ids.some((id, i) => id !== AISLES[i].id);
  // Échap pendant un déplacement au clavier l'annule, sans fermer la feuille
  const dragging = useRef(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const name = (id: string | number) => aisleName(String(id));
  const place = (id: string | number) => `place ${ids.indexOf(id as AisleId) + 1} sur ${ids.length}`;
  const announcements: Announcements = {
    onDragStart: ({ active }) => `${name(active.id)} soulevé, ${place(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${name(active.id)}, ${place(over.id)}.` : undefined),
    onDragEnd: ({ active, over }) => (over ? `${name(active.id)} posé, ${place(over.id)}.` : `${name(active.id)} reposé.`),
    onDragCancel: ({ active }) => `Déplacement annulé, ${name(active.id)} revient à sa place.`,
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    dragging.current = false;
    if (!over || active.id === over.id) return;
    onChange(arrayMove(ids, ids.indexOf(active.id as AisleId), ids.indexOf(over.id as AisleId)));
  };

  return (
    <Sheet open onClose={() => { if (!dragging.current) onClose(); }} title="L'ordre des rayons">
      <div className="flex flex-col gap-3">
        <p className="text-sm text-sec">Rangez-les comme dans votre magasin : la liste suit le même chemin, pour toute la tribu.</p>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[vertical]}
          accessibility={{
            announcements,
            screenReaderInstructions: { draggable: "Espace pour soulever le rayon, flèches haut et bas pour le déplacer, Espace pour le poser, Échap pour annuler." },
          }}
          onDragStart={() => { dragging.current = true; }}
          onDragCancel={() => { dragging.current = false; }}
          onDragEnd={onDragEnd}
        >
          <SortableContext items={ids} strategy={verticalListSortingStrategy}>
            <ol className="flex flex-col gap-1.5">
              {ids.map((id, i) => <AisleRow key={id} id={id} rank={i + 1} look={look[id]} />)}
            </ol>
          </SortableContext>
        </DndContext>
        {custom && <Button variant="ghost" icon="refresh" onClick={() => onChange([])}>Revenir à l'ordre de départ</Button>}
      </div>
    </Sheet>
  );
}

function AisleRow({ id, rank, look }: { id: AisleId; rank: number; look: { icon: IconName; tone: string } }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id,
    attributes: { roleDescription: "rayon à déplacer" },
    transition: { duration: 220, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
  });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex h-[52px] items-center gap-3 rounded-medium pr-1.5 pl-3 ${isDragging ? "relative z-10 bg-card shadow-nav ring-2 ring-control" : "bg-card"}`}
    >
      <span aria-hidden="true" className="w-5 text-right text-[13px] font-semibold text-muted tabular-nums">{rank}</span>
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] ${look.tone}`}><Icon name={look.icon} size={17} /></span>
      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{aisleName(id)}</span>
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Déplacer ${aisleName(id)}`}
        className="flex h-11 w-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-small text-sec active:cursor-grabbing"
      >
        <Icon name="grip" size={20} strokeWidth={2.6} />
      </button>
    </li>
  );
}
