"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

import { FluidEntity } from "@/components/ui/fluid-entity";
import { CloseIcon } from "@/components/ui/icons";
import { LiquidProgress } from "@/components/ui/liquid-progress";
import { markXpSeenAction, pullXpFeedbackAction } from "@/lib/actions/progress";
import { entityTier, tierFor } from "@/lib/progress/level";
import type { XpFeedback as Feedback } from "@/lib/progress/service";
import { ACCENT_COOKIE } from "@/lib/progress/themes";
import { cn } from "@/lib/utils";

/** Événement à émettre après une action faite hors d'une navigation (ex. brief lu). */
export const XP_EVENT = "fluid:xp";

type Toast = { id: number; amount: number; from: number; to: number };
type LevelUp = { level: number; title: string | null };

/**
 * Retours de progression, jamais intrusifs :
 * - après une action, une goutte tombe dans une petite jauge (« +10 XP »), puis tout s'efface ;
 * - au passage de niveau, un moment court : la jauge se remplit et déborde, l'entité absorbe
 *   le liquide, le nouveau titre s'affiche. Une seule fois, sans bloquer l'app.
 * Les gains arrivent du serveur (re-rendu après une action) ou à chaque navigation.
 */
export function XpFeedback({ initial }: { initial: Feedback | null }) {
  const pathname = usePathname();
  const shown = useRef(new Set<string>());
  const levelShown = useRef(0);
  const [toast, setToast] = useState<Toast | null>(null);
  const [levelUp, setLevelUp] = useState<LevelUp | null>(null);

  const consume = useCallback((feedback: Feedback | null) => {
    if (!feedback) return;
    syncAccent(feedback.accent);
    const fresh = feedback.gains.filter((gain) => !shown.current.has(gain.id));
    for (const gain of fresh) shown.current.add(gain.id);
    const amount = fresh.reduce((sum, gain) => sum + gain.amount, 0);
    if (amount > 0) {
      const before = feedback.span > 0 ? feedback.ratio - amount / feedback.span : 0;
      setToast({ id: Date.now(), amount, from: Math.max(0, before), to: feedback.ratio });
    }
    const up =
      feedback.levelUp && feedback.levelUp.level > levelShown.current ? feedback.levelUp : null;
    if (up) {
      levelShown.current = up.level;
      setLevelUp(up);
    }
    if (fresh.length > 0 || up)
      void markXpSeenAction({ ids: fresh.map((gain) => gain.id), level: up?.level ?? null });
  }, []);

  // Re-rendu serveur (après une action qui revalide la page).
  useEffect(() => consume(initial), [initial, consume]);

  // Navigation, retour sur l'onglet, ou signal explicite.
  useEffect(() => {
    let cancelled = false;
    const pull = () =>
      void pullXpFeedbackAction().then((feedback) => {
        if (!cancelled) consume(feedback);
      });
    pull();
    const onVisible = () => {
      if (document.visibilityState === "visible") pull();
    };
    window.addEventListener(XP_EVENT, pull);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.removeEventListener(XP_EVENT, pull);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [pathname, consume]);

  const closeToast = useCallback(() => setToast(null), []);
  const closeLevelUp = useCallback(() => setLevelUp(null), []);

  return (
    <>
      {toast ? <XpToast key={toast.id} toast={toast} onDone={closeToast} /> : null}
      {levelUp ? <LevelUpMoment levelUp={levelUp} onClose={closeLevelUp} /> : null}
    </>
  );
}

/** Le thème choisi suit l'utilisateur d'un appareil à l'autre (cookie lu avant le paint). */
function syncAccent(accent: string) {
  const root = document.documentElement;
  const current = root.getAttribute("data-accent") ?? "green";
  if (current === accent) return;
  if (accent === "green") root.removeAttribute("data-accent");
  else root.setAttribute("data-accent", accent);
  document.cookie = `${ACCENT_COOKIE}=${accent};path=/;max-age=31536000;samesite=lax`;
}

function XpToast({ toast, onDone }: { toast: Toast; onDone: () => void }) {
  const t = useTranslations("progress");
  const [filled, setFilled] = useState(false);
  useEffect(() => {
    // La jauge monte quand la goutte touche la surface, puis tout s'efface.
    const fill = window.setTimeout(() => setFilled(true), 650);
    const hide = window.setTimeout(onDone, 2600);
    return () => {
      window.clearTimeout(fill);
      window.clearTimeout(hide);
    };
  }, [onDone]);
  const ratio = filled ? toast.to : toast.from;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(6.75rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 md:bottom-8">
      <div
        role="status"
        className="flex animate-rise items-center gap-3 rounded-full border border-fg/10 bg-surface/70 py-2 pr-4 pl-3 inset-shadow-glass backdrop-blur-xl"
      >
        <div
          className="relative w-20"
          style={{ "--fill": `${Math.round(toast.to * 100)}%` } as CSSProperties}
        >
          <span
            aria-hidden
            className="absolute -top-3 left-[calc(var(--fill)-5px)] size-2.5 animate-drop-fall rounded-drop bg-accent"
          />
          <LiquidProgress
            value={Math.round(ratio * 100)}
            size="sm"
            label={t("feedback.gain", { xp: toast.amount })}
          />
        </div>
        <span className="font-display text-sm font-semibold text-accent tabular-nums">
          {t("feedback.gain", { xp: toast.amount })}
        </span>
      </div>
    </div>
  );
}

function LevelUpMoment({ levelUp, onClose }: { levelUp: LevelUp; onClose: () => void }) {
  const t = useTranslations("progress");
  // 0 : la jauge se remplit · 1 : elle déborde · 2 : l'entité absorbe · 3 : le titre apparaît.
  const [phase, setPhase] = useState(0);
  const [fill, setFill] = useState(0);

  useEffect(() => {
    const steps = [
      window.setTimeout(() => setFill(100), 80),
      window.setTimeout(() => setPhase(1), 900),
      window.setTimeout(() => setPhase(2), 1500),
      window.setTimeout(() => setPhase(3), 2150),
      window.setTimeout(onClose, 7000),
    ];
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      steps.forEach((step) => window.clearTimeout(step));
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const tier = tierFor(levelUp.level);
  const newTitle = tier === levelUp.level;
  const title = levelUp.title ?? t(`titles.fallback.${tier}`);

  return (
    <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-6">
      <div
        role="status"
        aria-live="polite"
        // Verre dépoli : très transparent, flou et saturation du fond, liseré clair, reflet en haut.
        className="pointer-events-auto relative isolate flex w-full max-w-xs animate-rise flex-col items-center gap-5 overflow-hidden rounded-4xl border border-white/15 bg-surface/30 px-6 pt-8 pb-7 text-center inset-shadow-glass backdrop-blur-2xl backdrop-saturate-150"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-white/10 via-white/[0.02] to-transparent"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label={t("feedback.close")}
          className="absolute top-3 right-3 grid size-9 place-items-center rounded-full text-muted transition-colors outline-none hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
        >
          <CloseIcon className="size-4" />
        </button>

        <div className="relative grid h-40 w-full place-items-center">
          <FluidEntity
            size="md"
            tier={entityTier(levelUp.level)}
            lively
            className={cn("absolute top-0 size-24", phase >= 2 && "animate-pop")}
          />
          <div className={cn("absolute bottom-0", phase >= 2 && "animate-absorb")}>
            {phase === 1 ? (
              <span
                aria-hidden
                className="absolute inset-0 animate-overflow rounded-full bg-accent/40"
              />
            ) : null}
            <LiquidProgress
              shape="circle"
              size="sm"
              value={fill}
              label={t("feedback.levelUp", { level: levelUp.level })}
              valueText={String(levelUp.level)}
            />
          </div>
        </div>

        <div className={cn("flex flex-col gap-1", phase >= 3 ? "animate-rise" : "invisible")}>
          <p className="font-display text-2xl font-semibold tracking-tight">
            {t("feedback.levelUp", { level: levelUp.level })}
          </p>
          <p className="text-sm text-muted">
            {newTitle ? t("feedback.newTitle") : t("titles.current")}
          </p>
          <p className="font-display text-lg font-medium text-accent">{title}</p>
        </div>
      </div>
    </div>
  );
}
