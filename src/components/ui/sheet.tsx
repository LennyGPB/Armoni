"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { Button } from "./button";
import { CloseIcon } from "./icons";

type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Boutons d'action, collés en bas. */
  footer?: ReactNode;
  /** Empêche la fermeture (traitement en cours). */
  busy?: boolean;
  /** Fiche haute dès l'ouverture (ex. recherche : la liste de résultats a de la place). */
  tall?: boolean;
};

/**
 * Bottom sheet sur mobile, modale centrée sur desktop. `<dialog>` natif :
 * focus piégé, Échap, fond inerte, retour du focus au bouton d'origine.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  busy = false,
  tall = false,
}: SheetProps) {
  const t = useTranslations("dump");
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        if (busy) event.preventDefault();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
      className={cn(
        // Verre dépoli : très transparent, flou et saturation de la page derrière, liseré clair.
        "mx-0 mt-auto mb-0 max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-4xl border border-b-0 border-white/12 bg-surface/35 bg-linear-to-b from-white/8 via-white/[0.02] to-transparent p-0 text-fg inset-shadow-glass backdrop-blur-2xl backdrop-saturate-150",
        "md:m-auto md:max-h-[85dvh] md:max-w-xl md:rounded-bubble md:border-b",
        "backdrop:bg-bg/40 backdrop:backdrop-blur-[2px]",
        "open:animate-rise motion-reduce:open:animate-none",
        tall && "min-h-[80dvh] md:min-h-[70dvh]",
      )}
    >
      {open ? (
        <div className="flex max-h-[inherit] flex-col">
          {/* Poignée (repère visuel du bottom sheet sur mobile). */}
          <span
            aria-hidden
            className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-fg/15 md:hidden"
          />
          <header className="flex items-center justify-between gap-4 px-6 pt-4 pb-2 md:pt-6">
            <h2 id={titleId} className="font-display text-2xl font-semibold tracking-tight">
              {title}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("close")}
              onClick={onClose}
              disabled={busy}
            >
              <CloseIcon />
            </Button>
          </header>
          <div className="flex-1 overflow-y-auto px-6 pt-2 pb-6">{children}</div>
          {footer ? (
            <footer className="flex flex-col-reverse gap-2 border-t border-border px-6 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end">
              {footer}
            </footer>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}
