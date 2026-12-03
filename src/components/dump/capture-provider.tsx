"use client";

import { useTranslations } from "next-intl";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { DumpDialog, type DumpPrefill } from "./dump-dialog";

type CaptureContextValue = {
  /** Ouvre le dump ; avec `text`, le texte est analysé tout de suite (même écran de validation). */
  openCapture: (options?: { text?: string; onDumpCreated?: (dumpId: string) => void }) => void;
  isOpen: boolean;
};

const CaptureContext = createContext<CaptureContextValue | null>(null);

/** Ouvre la zone de dump depuis n'importe quel bouton (BottomNav, en-tête desktop). */
export function useCapture() {
  return useContext(CaptureContext);
}

const TOAST_DURATION_MS = 3500;

export function CaptureProvider({ children }: { children: ReactNode }) {
  const t = useTranslations("dump");
  const [isOpen, setIsOpen] = useState(false);
  const [toast, setToast] = useState<{ key: number; count: number } | null>(null);

  const [prefill, setPrefill] = useState<DumpPrefill | null>(null);

  const openCapture = useCallback(
    (options?: { text?: string; onDumpCreated?: (dumpId: string) => void }) => {
      if (options?.text?.trim())
        setPrefill({ id: Date.now(), text: options.text, onDumpCreated: options.onDumpCreated });
      setIsOpen(true);
    },
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return (
    <CaptureContext value={{ openCapture, isOpen }}>
      {children}
      <DumpDialog
        open={isOpen}
        onClose={() => setIsOpen(false)}
        onConfirmed={(count) => setToast({ key: Date.now(), count })}
        prefill={prefill}
      />
      {/* Région live toujours présente : les lecteurs d'écran annoncent chaque nouveau message. */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 md:bottom-8"
      >
        {toast ? (
          <p
            key={toast.key}
            className="animate-rise rounded-full border border-fg/10 bg-surface/80 px-5 py-3 text-sm font-medium text-fg inset-shadow-glass backdrop-blur-xl motion-reduce:animate-none"
          >
            {t("toast", { count: toast.count })}
          </p>
        ) : null}
      </div>
    </CaptureContext>
  );
}
