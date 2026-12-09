"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  verticalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, useState, useTransition, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { CloseIcon } from "@/components/ui/icons";
import { SECTION_ACTION } from "@/components/ui/section-header";
import { Sheet } from "@/components/ui/sheet";
import { reorderModulesAction } from "@/lib/actions/modules";
import { toggleModule } from "@/lib/actions/profile";
import { cn } from "@/lib/utils";
import type { ModuleKey } from "@/modules/keys";

export type SortableModule = { key: ModuleKey; name: string; card: ReactNode };

/**
 * Grille des modules actifs, réordonnable : appui long (tactile) ou glisser (souris) sur une
 * carte, ou clavier via la poignée (Espace, flèches, Espace). L'ordre est gardé en base.
 * « Modifier » affiche un bouton pour retirer chaque module (désactivé, ses données sont gardées).
 */
export function SortableModules({
  items,
  titleId,
  title,
}: {
  items: SortableModule[];
  titleId: string;
  title: string;
}) {
  const t = useTranslations("modules");
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState<SortableModule | null>(null);
  const [removeFailed, setRemoveFailed] = useState(false);
  const [removePending, startRemove] = useTransition();
  const [order, setOrder] = useState(() => items.map((item) => item.key));
  const [, startTransition] = useTransition();
  // Un glisser se termine par un clic sur la carte : on l'avale pour ne pas ouvrir le module.
  const justDragged = useRef(false);

  // Les cartes viennent du serveur : un module activé ou désactivé ailleurs s'ajoute ou disparaît.
  const known = items.map((item) => item.key);
  const current = [
    ...order.filter((key) => known.includes(key)),
    ...known.filter((key) => !order.includes(key)),
  ];
  const byKey = new Map(items.map((item) => [item.key, item]));

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function remove(key: ModuleKey) {
    setRemoveFailed(false);
    startRemove(async () => {
      const result = await toggleModule(key, false);
      if (!result.ok) {
        setRemoveFailed(true);
        return;
      }
      setRemoving(null);
      router.refresh();
    });
  }

  // Le dernier module ne peut pas être retiré.
  const canRemove = current.length > 1;

  function onDragEnd({ active, over }: DragEndEvent) {
    justDragged.current = true;
    window.setTimeout(() => (justDragged.current = false), 0);
    if (!over || active.id === over.id) return;
    const next = arrayMove(
      current,
      current.indexOf(active.id as ModuleKey),
      current.indexOf(over.id as ModuleKey),
    );
    setOrder(next);
    startTransition(async () => {
      const result = await reorderModulesAction(next);
      if (!result.ok) setOrder(current);
    });
  }

  return (
    <>
      <div className="flex items-baseline justify-between">
        <h2 id={titleId} className="text-xs font-semibold tracking-[0.2em] text-muted uppercase">
          {title}
        </h2>
        <div className="flex items-baseline gap-4">
          {canRemove || editing ? (
            <button
              type="button"
              aria-pressed={editing}
              onClick={() => setEditing(!editing)}
              className={cn(SECTION_ACTION, editing && "text-fg")}
            >
              {editing ? t("editDone") : t("edit")}
            </button>
          ) : null}
          <Link href="/profile" className={SECTION_ACTION}>
            {t("settings")}
          </Link>
        </div>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
        onDragCancel={() => (justDragged.current = false)}
        accessibility={{
          screenReaderInstructions: { draggable: t("dragInstructions") },
          announcements: {
            onDragStart: ({ active }) =>
              t("dragStart", { name: byKey.get(active.id as ModuleKey)?.name ?? "" }),
            onDragOver: ({ active, over }) =>
              over
                ? t("dragOver", {
                    name: byKey.get(active.id as ModuleKey)?.name ?? "",
                    position: current.indexOf(over.id as ModuleKey) + 1,
                  })
                : "",
            onDragEnd: ({ active, over }) =>
              t("dragEnd", {
                name: byKey.get(active.id as ModuleKey)?.name ?? "",
                position: current.indexOf((over?.id ?? active.id) as ModuleKey) + 1,
              }),
            onDragCancel: ({ active }) =>
              t("dragCancel", { name: byKey.get(active.id as ModuleKey)?.name ?? "" }),
          },
        }}
      >
        <SortableContext items={current} strategy={verticalListSortingStrategy}>
          <ul
            className="flex flex-col gap-3"
            onClickCapture={(event) => {
              // En mode édition, la carte n'ouvre pas le module (seul le bouton « retirer » agit).
              if (editing && !(event.target as HTMLElement).closest("[data-remove]")) {
                event.preventDefault();
                event.stopPropagation();
                return;
              }
              if (!justDragged.current) return;
              event.preventDefault();
              event.stopPropagation();
            }}
          >
            {current.map((key) => {
              const item = byKey.get(key);
              return item ? (
                <SortableCard key={key} id={key} label={t("move", { name: item.name })}>
                  {item.card}
                  {editing && canRemove ? (
                    <button
                      type="button"
                      data-remove
                      aria-label={t("remove", { name: item.name })}
                      onClick={() => setRemoving(item)}
                      className="absolute -top-1.5 -left-1.5 z-10 grid size-9 animate-pop place-items-center outline-none focus-visible:outline-2 focus-visible:outline-accent motion-reduce:animate-none"
                    >
                      <span className="absolute inset-0 animate-blob rounded-blob bg-danger inset-shadow-button motion-reduce:animate-none" />
                      <CloseIcon className="relative size-4 text-white" />
                    </button>
                  ) : null}
                </SortableCard>
              ) : null;
            })}
          </ul>
        </SortableContext>
      </DndContext>

      <Sheet
        open={removing !== null}
        onClose={() => {
          if (!removePending) setRemoving(null);
        }}
        title={removing ? t("removeTitle", { name: removing.name }) : ""}
        busy={removePending}
        footer={
          removing ? (
            <>
              <Button
                variant="ghost"
                size="lg"
                onClick={() => setRemoving(null)}
                disabled={removePending}
              >
                {t("removeNo")}
              </Button>
              <Button
                size="lg"
                onClick={() => remove(removing.key)}
                loading={removePending}
                className="bg-danger text-white hover:bg-danger/88 sm:min-w-44"
              >
                {t("removeYes")}
              </Button>
            </>
          ) : null
        }
      >
        <div className="flex flex-col gap-3 py-2">
          <p className="text-pretty text-soft">{t("removeHint")}</p>
          {removeFailed ? (
            <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
              {t("removeError")}
            </p>
          ) : null}
        </div>
      </Sheet>
    </>
  );
}

function SortableCard({
  id,
  label,
  children,
}: {
  id: ModuleKey;
  label: string;
  children: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  return (
    <li
      ref={setNodeRef}
      // Glisser avec la souris ou au doigt sur toute la carte ; le clavier passe par la poignée.
      onMouseDown={(event) => listeners?.onMouseDown?.(event)}
      onTouchStart={(event) => listeners?.onTouchStart?.(event)}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group relative touch-manipulation select-none [-webkit-touch-callout:none]",
        isDragging && "z-10 scale-[1.04] opacity-90 drop-shadow-xl",
      )}
    >
      {children}
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        onKeyDown={(event) => listeners?.onKeyDown?.(event)}
        aria-label={label}
        className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-surface/80 text-muted opacity-0 backdrop-blur outline-none group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-accent"
      >
        <svg aria-hidden viewBox="0 0 16 16" className="size-4 fill-current">
          {[4, 8, 12].flatMap((y) => [
            <circle key={`a${y}`} cx="6" cy={y} r="1.2" />,
            <circle key={`b${y}`} cx="10" cy={y} r="1.2" />,
          ])}
        </svg>
      </button>
    </li>
  );
}
