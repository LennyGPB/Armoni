"use client";

import Image from "next/image";
import { useMessages, useTranslations } from "next-intl";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ComponentType,
  type RefObject,
  type SVGProps,
} from "react";

import { ModuleHero } from "@/components/modules/module-hero";
import { hasAnswer, ModuleQuestions } from "@/components/modules/module-questions";
import {
  AspirationsField,
  IdentityField,
  InterestsField,
  ModulesField,
  RhythmField,
  ToneField,
} from "@/components/profile/profile-fields";
import { Button } from "@/components/ui/button";
import { ChipGroup } from "@/components/ui/chip-group";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { HighlightedText } from "@/components/ui/highlighted-text";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/sheet";
import { lookupMessage } from "@/i18n/lookup";
import { finishOnboarding, generateMyProfile, goToStep, saveStep } from "@/lib/actions/onboarding";
import {
  MAX_ASPIRATIONS,
  type IdentityStep,
  type Rhythm,
  type ToneKey,
} from "@/lib/profile/options";
import { buildSteps, moduleOfStep, type OnboardingStep } from "@/lib/profile/steps";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { cn } from "@/lib/utils";
import {
  MODULES,
  screenQuestions,
  type ModuleAnswers,
  type ModuleKey,
  type ModuleTone,
} from "@/modules/registry";
import { MODULE_TONE_CLASSES } from "@/modules/tone-classes";
import type { OnboardingHighlight } from "@/modules/types";

import { OnboardingEntity } from "./onboarding-entity";
import { StepProgress } from "./step-progress";

export type OnboardingInitial = {
  step: OnboardingStep;
  identity: IdentityStep;
  aspirations: string[];
  interests: string[];
  rhythm: Rhythm;
  tone: ToneKey;
  modules: ModuleKey[];
  moduleAnswers: Partial<Record<ModuleKey, ModuleAnswers>>;
  generated: { aiSummary: string; startTitle: string; suggestedHabits: string[] } | null;
};

type ErrorKey = "save" | "generate" | "invalid";

/** Apparition en cascade des blocs d'un écran (désactivée si l'utilisateur réduit les animations). */
const STAGGER = cn(
  "[&>*]:animate-rise [&>*]:[animation-fill-mode:both]",
  "[&>*:nth-child(2)]:[animation-delay:70ms] [&>*:nth-child(3)]:[animation-delay:140ms] [&>*:nth-child(4)]:[animation-delay:210ms]",
  "motion-reduce:[&>*]:animate-none",
);

const GENERATING_LINES = ["line1", "line2", "line3", "line4"] as const;

export function OnboardingFlow({ initial }: { initial: OnboardingInitial }) {
  const t = useTranslations("onboarding");
  const messages = useMessages();
  const headingRef = useRef<HTMLHeadingElement>(null);

  const [identity, setIdentity] = useState(initial.identity);
  const [aspirations, setAspirations] = useState(initial.aspirations);
  const [interests, setInterests] = useState(initial.interests);
  const [rhythm, setRhythm] = useState(initial.rhythm);
  const [tone, setTone] = useState(initial.tone);
  const [modules, setModules] = useState(initial.modules);
  const [moduleAnswers, setModuleAnswers] = useState(initial.moduleAnswers);
  const [generated, setGenerated] = useState(initial.generated);
  const [keptHabits, setKeptHabits] = useState<string[]>(initial.generated?.suggestedHabits ?? []);
  // Temps forts des modules (ex. premières recos lecture), fournis à la génération.
  const [highlights, setHighlights] = useState<OnboardingHighlight[]>([]);

  const [step, setStep] = useState<OnboardingStep>(initial.step);
  const [direction, setDirection] = useState<"next" | "back">("next");
  const [error, setError] = useState<ErrorKey | null>(null);
  const [pending, startTransition] = useTransition();
  const [generating, setGenerating] = useState(false);
  const [confirmSkip, setConfirmSkip] = useState(false);
  // La barre du haut passe en verre dépoli dès que la page défile.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // Garde contre un double lancement (Strict Mode rejoue les effets en dev) : un appel IA coûte.
  const generationStarted = useRef(false);

  const steps = buildSteps(modules);
  const index = Math.max(0, steps.indexOf(step));
  const moduleStep = moduleOfStep(step);

  // Le focus suit le titre de chaque écran (lecteurs d'écran, clavier).
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step]);

  const runGeneration = useCallback(() => {
    generationStarted.current = true;
    setError(null);
    setGenerating(true);
    startTransition(async () => {
      const result = await generateMyProfile();
      setGenerating(false);
      if (!result.ok) {
        setError("generate");
        return;
      }
      setGenerated(result);
      setKeptHabits(result.suggestedHabits);
      setHighlights(result.highlights);
      setDirection("next");
      setStep("reveal");
    });
  }, []);

  // L'écran de génération se lance tout seul.
  useEffect(() => {
    if (step === "generate" && !generationStarted.current) runGeneration();
  }, [step, runGeneration]);

  function canContinue(): boolean {
    switch (step) {
      case "aspirations":
        return aspirations.length > 0;
      case "rhythm":
        return rhythm.chronotype !== null && rhythm.dailyTime !== null;
      case "modules":
        return modules.length > 0;
      default:
        return true;
    }
  }

  /** Écran facultatif sans réponse : le bouton devient « Passer ». */
  function isSkippable(): boolean {
    if (step === "identity") return identity.identityTags.length === 0;
    if (step === "identityDetail") return !identity.identity?.trim();
    if (step === "interests") return interests.length === 0;
    if (moduleStep) {
      return !hasAnswer(
        screenQuestions(moduleStep.key, moduleStep.screen),
        moduleAnswers[moduleStep.key] ?? {},
      );
    }
    return false;
  }

  function stepData(current: OnboardingStep): unknown {
    switch (current) {
      case "identity":
      case "identityDetail":
        return identity;
      case "aspirations":
        return { aspirations };
      case "interests":
        return { interests };
      case "rhythm":
        return { rhythm };
      case "tone":
        return { tone };
      case "modules":
        return { modules };
      default: {
        const screen = moduleOfStep(current);
        return screen ? (moduleAnswers[screen.key] ?? {}) : null;
      }
    }
  }

  function next(force = false) {
    if (!canContinue() || pending) return;
    // « Qui es-tu ? » sans réponse : on explique pourquoi c'est utile avant de passer.
    if (step === "identity" && identity.identityTags.length === 0 && !force) {
      setConfirmSkip(true);
      return;
    }
    setConfirmSkip(false);
    setError(null);
    if (step === "reveal") {
      startTransition(async () => {
        const result = await finishOnboarding(keptHabits);
        // En cas de succès, l'action redirige vers l'accueil.
        if (!result.ok) setError("save");
      });
      return;
    }
    // Après l'écran Modules, la liste des étapes dépend des modules choisis.
    const nextStep = buildSteps(modules)[index + 1] ?? "generate";
    startTransition(async () => {
      const result = await saveStep(step, stepData(step), nextStep);
      if (!result.ok) {
        setError(result.error === "invalid" ? "invalid" : "save");
        return;
      }
      if (nextStep === "generate") generationStarted.current = false;
      setDirection("next");
      setStep(nextStep);
    });
  }

  function back() {
    const previous = steps[index - 1];
    if (!previous || pending) return;
    setError(null);
    // On ne revient jamais sur l'écran de génération : on saute à l'écran d'avant.
    const target = previous === "generate" ? (steps[index - 2] ?? previous) : previous;
    generationStarted.current = false;
    setDirection("back");
    setStep(target);
    void goToStep(target);
  }

  const moduleName = (key: ModuleKey) => lookupMessage(messages, `registry.${key}.name`) ?? key;

  const header = ((): { title: string; hint?: string } => {
    if (moduleStep) {
      return { title: moduleName(moduleStep.key) };
    }
    switch (step) {
      case "welcome":
        return { title: t("welcome.title") };
      case "identity":
        return { title: t("identity.title"), hint: t("identity.hint") };
      case "identityDetail":
        return { title: t("identityDetail.title"), hint: t("identityDetail.hint") };
      case "aspirations":
        return {
          title: t("aspirations.title"),
          hint:
            aspirations.length >= MAX_ASPIRATIONS
              ? t("aspirations.max", { max: MAX_ASPIRATIONS })
              : t("aspirations.hint"),
        };
      case "interests":
        return { title: t("interests.title"), hint: t("interests.hint") };
      case "rhythm":
        return { title: t("rhythm.title"), hint: t("rhythm.hint") };
      case "tone":
        return { title: t("tone.title"), hint: t("tone.hint") };
      case "modules":
        return { title: t("modules.title"), hint: t("modules.hint") };
      case "generate":
        return { title: t("generating.title") };
      default:
        return { title: t("reveal.title") };
    }
  })();

  const progressLabel = t("progress", { current: index + 1, total: steps.length });
  const centered = step === "welcome" || step === "generate";
  const ModuleIcon = moduleStep ? MODULES[moduleStep.key].icon : null;
  const skippable = isSkippable();
  const cta =
    step === "welcome"
      ? t("welcome.cta")
      : step === "reveal"
        ? t("finish")
        : skippable
          ? t("skip")
          : t("continue");

  return (
    <div className="flex min-h-dvh w-full flex-col">
      {/* L'entité reste en haut sur tout le parcours ; sur la génération, c'est la grande entité centrale. */}
      <PageBackdrop tall={step === "welcome"} />
      {step !== "generate" ? <OnboardingEntity compact={step !== "welcome"} /> : null}
      {/* Barre du haut : retour, progression liquide, compteur. */}
      {/* Masquée sur l'accueil : l'entité y occupe tout l'écran. */}
      <div
        className={cn(
          "sticky top-0 z-20 -mx-5 grid grid-cols-[2.75rem_1fr_2.75rem] items-center gap-3 border-b px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3",
          "transition-[background-color,border-color,backdrop-filter] duration-300 motion-reduce:transition-none",
          // Verre dépoli dès qu'on fait défiler ; transparent tout en haut.
          scrolled
            ? "border-fg/8 bg-bg/55 inset-shadow-glass backdrop-blur-xl backdrop-saturate-150"
            : "border-transparent bg-transparent",
          step === "welcome" && "hidden",
        )}
      >
        {index > 0 && step !== "generate" ? (
          <button
            type="button"
            aria-label={t("back")}
            onClick={back}
            disabled={pending}
            className={cn(
              "group/back relative grid size-11 place-items-center text-on-accent",
              "transition-[scale,opacity] duration-200 active:scale-90 disabled:opacity-40",
              "outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
              "motion-reduce:transition-none motion-reduce:active:scale-100",
            )}
          >
            {/* Goutte verte qui ondule ; la flèche reste fixe par-dessus. */}
            <span
              aria-hidden
              className="absolute inset-0 animate-blob rounded-blob bg-accent inset-shadow-button transition-colors group-hover/back:bg-accent/88 motion-reduce:animate-none"
            />
            <ArrowLeftIcon className="relative size-5 transition-transform duration-200 group-hover/back:-translate-x-0.5 motion-reduce:transition-none" />
          </button>
        ) : (
          <span aria-hidden />
        )}
        <StepProgress value={index} max={steps.length - 1} label={progressLabel} />
        <span aria-hidden className="text-right text-xs text-muted tabular-nums">
          {t("counter", { current: index + 1, total: steps.length })}
        </span>
      </div>

      <section
        key={step}
        aria-labelledby="onboarding-title"
        className={cn(
          "relative z-10 flex flex-1 flex-col gap-8 pt-6 pb-10 motion-reduce:animate-none",
          direction === "next" ? "animate-slide-next" : "animate-slide-back",
          centered && "justify-center text-center",
        )}
      >
        {step === "generate" ? (
          <FluidEntity size="xl" lively listening={generating} className="mx-auto my-4" />
        ) : null}
        {/* Accueil : on laisse la place à l'entité en haut. */}
        {step === "welcome" ? <div aria-hidden className="h-[26vh] shrink-0" /> : null}

        <header className={cn("flex flex-col gap-3", centered && "items-center")}>
          {moduleStep && ModuleIcon ? (
            <ModuleStepHero
              ref={headingRef}
              name={header.title}
              icon={ModuleIcon}
              tone={MODULES[moduleStep.key].tone}
              screen={moduleStep.screen}
              screens={MODULES[moduleStep.key].screens.length}
              label={t("moduleLabel")}
              progressLabel={t("moduleScreen", {
                current: moduleStep.screen + 1,
                total: MODULES[moduleStep.key].screens.length,
              })}
            />
          ) : (
            <h1
              id="onboarding-title"
              ref={headingRef}
              tabIndex={-1}
              className={cn(
                "font-display font-semibold tracking-tight text-balance outline-none",
                centered ? "text-[2.75rem] leading-[1.05]" : "text-[2.5rem] leading-[1.05]",
              )}
            >
              {header.title}
            </h1>
          )}
          {header.hint ? (
            <p className={cn("text-pretty text-soft", centered ? "max-w-sm text-lg" : "text-base")}>
              {header.hint}
            </p>
          ) : null}
        </header>

        {error ? (
          <p role="alert" className="rounded-bubble-sm bg-danger/10 px-4 py-3 text-sm text-danger">
            {t(`errors.${error}`)}
          </p>
        ) : null}

        <div className={cn("flex flex-col gap-8", STAGGER)}>
          {step === "identity" ? (
            <IdentityField value={identity} onChange={setIdentity} part="tags" />
          ) : null}
          {step === "identityDetail" ? (
            <IdentityField value={identity} onChange={setIdentity} part="detail" />
          ) : null}
          {step === "aspirations" ? (
            <AspirationsField value={aspirations} onChange={setAspirations} />
          ) : null}
          {step === "interests" ? (
            <InterestsField value={interests} onChange={setInterests} />
          ) : null}
          {step === "rhythm" ? <RhythmField value={rhythm} onChange={setRhythm} /> : null}
          {step === "tone" ? <ToneField value={tone} onChange={setTone} /> : null}
          {step === "modules" ? <ModulesField value={modules} onChange={setModules} /> : null}
          {moduleStep ? (
            <ModuleQuestions
              moduleKey={moduleStep.key}
              screen={moduleStep.screen}
              answers={moduleAnswers[moduleStep.key] ?? {}}
              onChange={(answers) =>
                setModuleAnswers({ ...moduleAnswers, [moduleStep.key]: answers })
              }
            />
          ) : null}
          {step === "generate" ? (
            <GeneratingStatus
              active={generating}
              failed={error === "generate"}
              onRetry={runGeneration}
            />
          ) : null}
          {step === "reveal" && generated ? (
            <Reveal
              generated={generated}
              keptHabits={keptHabits}
              onHabitsChange={setKeptHabits}
              highlights={highlights}
            />
          ) : null}
        </div>
      </section>

      {step !== "generate" ? (
        <div className="sticky bottom-0 z-20 -mx-5 px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <Button
            size="lg"
            variant={skippable ? "secondary" : "primary"}
            className="w-full"
            onClick={() => next()}
            disabled={!canContinue()}
            loading={pending}
          >
            {cta}
            <ArrowRightIcon className="transition-transform duration-200 group-hover/button:translate-x-1 motion-reduce:transition-none" />
          </Button>
        </div>
      ) : null}

      <Sheet
        open={confirmSkip}
        onClose={() => setConfirmSkip(false)}
        title={t("identitySkip.title")}
        footer={
          <>
            <Button variant="ghost" size="lg" onClick={() => next(true)}>
              {t("identitySkip.skip")}
            </Button>
            <Button size="lg" onClick={() => setConfirmSkip(false)}>
              {t("identitySkip.choose")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col items-center gap-5 py-2 text-center">
          <FluidEntity size="md" />
          <p className="max-w-sm text-pretty text-soft">{t("identitySkip.body")}</p>
        </div>
      </Sheet>
    </div>
  );
}

/** En-tête d'une étape de module : l'en-tête commun des modules + segments de progression. */
function ModuleStepHero({
  ref,
  name,
  icon,
  tone,
  screen,
  screens,
  label,
  progressLabel,
}: {
  ref: RefObject<HTMLHeadingElement | null>;
  name: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  tone: ModuleTone;
  screen: number;
  screens: number;
  label: string;
  progressLabel: string;
}) {
  const colors = MODULE_TONE_CLASSES[tone];
  return (
    <ModuleHero
      icon={icon}
      tone={tone}
      label={label}
      title={name}
      headingRef={ref}
      headingId="onboarding-title"
    >
      {/* Progression dans le module : écran en cours allongé, écrans faits estompés. */}
      <div role="img" aria-label={progressLabel} className="flex gap-1.5">
        {Array.from({ length: screens }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-1.5 rounded-full transition-[width,background-color] duration-500 motion-reduce:transition-none",
              index === screen
                ? cn("w-8", colors.solid)
                : index < screen
                  ? cn("w-3", colors.faded)
                  : "w-3 bg-fg/15",
            )}
          />
        ))}
      </div>
    </ModuleHero>
  );
}

/** Pendant la génération : une phrase qui change toutes les 2 s, puis « Réessayer » en cas d'échec. */
function GeneratingStatus({
  active,
  failed,
  onRetry,
}: {
  active: boolean;
  failed: boolean;
  onRetry: () => void;
}) {
  const t = useTranslations("onboarding");
  const [line, setLine] = useState(0);

  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(
      () => setLine((current) => Math.min(current + 1, GENERATING_LINES.length - 1)),
      2200,
    );
    return () => window.clearInterval(timer);
  }, [active]);

  return (
    <div role="status" className="flex min-h-16 flex-col items-center gap-4">
      {active ? (
        <p key={line} className="animate-rise text-soft motion-reduce:animate-none">
          {t(`generating.${GENERATING_LINES[line]}`)}
        </p>
      ) : null}
      {failed ? (
        <Button variant="secondary" onClick={onRetry}>
          {t("retry")}
        </Button>
      ) : null}
    </div>
  );
}

/** Délais d'apparition des phrases du portrait (classes complètes : détectées par Tailwind). */
const SENTENCE_DELAYS = [
  "[animation-delay:500ms]",
  "[animation-delay:1300ms]",
  "[animation-delay:2100ms]",
  "[animation-delay:2900ms]",
  "[animation-delay:3700ms]",
] as const;

/**
 * L'effet « waouh » : le titre de départ en vedette, puis le portrait qui s'écrit
 * phrase par phrase, puis les habitudes proposées.
 */
function Reveal({
  generated,
  keptHabits,
  onHabitsChange,
  highlights,
}: {
  generated: NonNullable<OnboardingInitial["generated"]>;
  keptHabits: string[];
  onHabitsChange: (habits: string[]) => void;
  highlights: OnboardingHighlight[];
}) {
  const t = useTranslations("onboarding.reveal");
  const sentences = generated.aiSummary.split(/(?<=[.!?…])\s+/).filter(Boolean);
  const habitsDelay = SENTENCE_DELAYS[Math.min(sentences.length, SENTENCE_DELAYS.length - 1)];

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-[0.2em] text-muted uppercase">
          {t("startTitle")}
        </p>
        <p className="animate-pop font-display text-[2.75rem] leading-[1.05] font-semibold tracking-tight text-balance text-accent motion-reduce:animate-none">
          {generated.startTitle}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-xs font-semibold tracking-[0.2em] text-muted uppercase">
          {t("portrait")}
        </p>
        <p className="text-xl leading-relaxed text-pretty text-fg">
          {sentences.map((sentence, index) => (
            <span
              key={index}
              className={cn(
                "animate-fade-in [animation-fill-mode:both] motion-reduce:animate-none",
                SENTENCE_DELAYS[Math.min(index, SENTENCE_DELAYS.length - 1)],
              )}
            >
              <HighlightedText text={sentence} />{" "}
            </span>
          ))}
        </p>
      </div>

      {generated.suggestedHabits.length > 0 ? (
        <div
          className={cn(
            "animate-rise [animation-fill-mode:both] motion-reduce:animate-none",
            habitsDelay,
          )}
        >
          <ChipGroup
            legend={t("habits")}
            hint={t("habitsHint")}
            options={generated.suggestedHabits.map((habit) => ({ value: habit, label: habit }))}
            value={keptHabits}
            multiple
            onChange={onHabitsChange}
          />
        </div>
      ) : null}

      {highlights.map((highlight) => (
        <div
          key={highlight.module}
          className={cn(
            "flex animate-rise flex-col gap-4 [animation-fill-mode:both] motion-reduce:animate-none",
            habitsDelay,
          )}
        >
          <p className="font-display text-lg font-semibold tracking-tight">{highlight.title}</p>
          <ul className="-mx-5 flex snap-x snap-mandatory scroll-px-5 [scrollbar-width:none] gap-3 overflow-x-auto px-5 pb-1 [&::-webkit-scrollbar]:hidden">
            {highlight.items.map((item) => (
              <li
                key={item.title}
                className="flex w-64 shrink-0 snap-start gap-3 rounded-bubble border border-border bg-surface p-4"
              >
                <span className="relative aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-bubble-sm border border-border bg-bg">
                  {item.image ? (
                    <Image src={item.image} alt="" fill sizes="56px" className="object-cover" />
                  ) : null}
                </span>
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="line-clamp-2 font-display leading-tight font-semibold">
                    {item.title}
                  </span>
                  {item.subtitle ? (
                    <span className="truncate text-xs text-muted">{item.subtitle}</span>
                  ) : null}
                  <span className="line-clamp-3 text-xs leading-relaxed text-soft">
                    {item.detail}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
