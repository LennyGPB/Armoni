"use client";

import { useMessages, useTranslations } from "next-intl";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
  type SVGProps,
} from "react";

import { CellThreads, neighbourLinks, useCellLayout } from "@/components/ui/cell-threads";
import { BareTextarea } from "@/components/ui/bare-textarea";
import { ChipGroup } from "@/components/ui/chip-group";
import {
  BoltIcon,
  CheckIcon,
  LeafIcon,
  ListIcon,
  MoonIcon,
  SmileIcon,
  SunIcon,
} from "@/components/ui/icons";
import { Textarea } from "@/components/ui/textarea";
import { lookupMessage } from "@/i18n/lookup";
import {
  ASPIRATIONS,
  CHRONOTYPES,
  DAILY_TIMES,
  IDENTITIES,
  INTERESTS,
  MAX_ASPIRATIONS,
  type IdentityStep,
  type Rhythm,
  type ToneKey,
} from "@/lib/profile/options";
import { cn } from "@/lib/utils";
import { MODULE_LIST, type ModuleKey, type ModuleTone } from "@/modules/registry";

/**
 * Champs du profil, contrôlés et sans logique serveur :
 * utilisés par l'onboarding (un écran chacun) et par la page Profil (bottom sheet).
 */

/**
 * Identité : les puces (« qui tu es ») et la précision libre (métier, situation).
 * L'onboarding les affiche sur deux écrans (`part`), la page Profil ensemble.
 */
export function IdentityField({
  value,
  onChange,
  part = "all",
}: {
  value: IdentityStep;
  onChange: (value: IdentityStep) => void;
  part?: "tags" | "detail" | "all";
}) {
  const t = useTranslations("profile.options.identity");
  const tStep = useTranslations("onboarding");
  const uid = useId();
  return (
    <div className="flex flex-col gap-6">
      {part !== "detail" ? (
        <ChipGroup
          legend={tStep("identity.title")}
          hideLegend
          hint={tStep("identity.hint")}
          options={IDENTITIES.map((key) => ({ value: key, label: t(key) }))}
          value={value.identityTags}
          multiple
          onChange={(tags) =>
            onChange({
              ...value,
              identityTags: tags.filter((tag): tag is IdentityStep["identityTags"][number] =>
                (IDENTITIES as readonly string[]).includes(tag),
              ),
            })
          }
        />
      ) : null}
      {part === "detail" ? (
        <BareTextarea
          id={`${uid}-identity`}
          label={tStep("identityDetail.label")}
          placeholder={tStep("identityDetail.placeholder")}
          defaultValue={value.identity ?? ""}
          maxLength={200}
          rows={4}
          onChange={(event) => onChange({ ...value, identity: event.target.value || null })}
        />
      ) : null}
      {part === "all" ? (
        <Textarea
          id={`${uid}-identity`}
          label={tStep("identityDetail.label")}
          placeholder={tStep("identityDetail.placeholder")}
          defaultValue={value.identity ?? ""}
          maxLength={200}
          rows={2}
          onChange={(event) => onChange({ ...value, identity: event.target.value || null })}
        />
      ) : null}
    </div>
  );
}

export function AspirationsField({
  value,
  onChange,
  max = MAX_ASPIRATIONS,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  max?: number;
}) {
  const t = useTranslations("profile.options.aspirations");
  const tStep = useTranslations("onboarding");
  return (
    <ChipGroup
      legend={tStep("aspirations.title")}
      hideLegend
      hint={value.length >= max ? tStep("aspirations.max", { max }) : tStep("aspirations.hint")}
      options={ASPIRATIONS.map((key) => ({ value: key, label: t(key) }))}
      value={value}
      multiple
      max={max}
      other={{
        label: tStep("other"),
        inputLabel: tStep("other"),
        placeholder: tStep("aspirations.otherPlaceholder"),
      }}
      onChange={onChange}
    />
  );
}

export function InterestsField({
  value,
  onChange,
}: {
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const t = useTranslations("profile.options.interests");
  const tStep = useTranslations("onboarding");
  return (
    <ChipGroup
      legend={tStep("interests.title")}
      hideLegend
      hint={tStep("interests.hint")}
      options={INTERESTS.map((key) => ({ value: key, label: t(key) }))}
      value={value}
      multiple
      other={{
        label: tStep("other"),
        inputLabel: tStep("other"),
        placeholder: tStep("interests.otherPlaceholder"),
      }}
      onChange={onChange}
    />
  );
}

export function RhythmField({
  value,
  onChange,
}: {
  value: Rhythm;
  onChange: (value: Rhythm) => void;
}) {
  const t = useTranslations("profile.options");
  const tStep = useTranslations("onboarding.rhythm");
  return (
    <div className="flex flex-col gap-8">
      <ChipGroup
        legend={tStep("chronotype")}
        options={CHRONOTYPES.map((key) => ({
          value: key,
          label: t(`chronotype.${key}`),
          icon: key === "early" ? SunIcon : MoonIcon,
        }))}
        value={value.chronotype ? [value.chronotype] : []}
        onChange={(next) =>
          onChange({ ...value, chronotype: CHRONOTYPES.find((key) => key === next[0]) ?? null })
        }
      />
      <ChipGroup
        legend={tStep("dailyTime")}
        options={DAILY_TIMES.map((key) => ({ value: key, label: t(`dailyTime.${key}`) }))}
        value={value.dailyTime ? [value.dailyTime] : []}
        onChange={(next) =>
          onChange({ ...value, dailyTime: DAILY_TIMES.find((key) => key === next[0]) ?? null })
        }
      />
    </div>
  );
}

/** Carte de module en cellule organique : une ligne (pastille, texte, coche), vrai bouton `aria-pressed`. */
function SelectCard({
  pressed,
  onClick,
  children,
  className,
  cellIndex = 0,
  ref,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
  /** Décale l'ondulation de la forme d'une cellule à l'autre. */
  cellIndex?: number;
  ref?: (node: HTMLButtonElement | null) => void;
}) {
  // Rebond seulement après une interaction.
  const [touched, setTouched] = useState(false);
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={pressed}
      onClick={() => {
        setTouched(true);
        onClick();
      }}
      className={cn(
        "group relative flex w-full items-center gap-4 border bg-surface py-4 pr-14 pl-4 text-left",
        "animate-cell rounded-cell",
        CELL_DELAYS[cellIndex % CELL_DELAYS.length],
        touched &&
          pressed &&
          "[animation:squish-in_0.45s_cubic-bezier(0.3,1.3,0.5,1),cell-morph_11s_ease-in-out_0.45s_infinite]",
        "transition-[border-color] duration-200 motion-reduce:transition-none",
        "border-border hover:border-fg/20 aria-pressed:border-accent",
        "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        "motion-reduce:animate-none",
        className,
      )}
    >
      {children}
      <span
        aria-hidden
        className="absolute top-1/2 right-5 grid size-6 -translate-y-1/2 place-items-center rounded-full border border-border text-on-accent transition-colors group-aria-pressed:border-accent group-aria-pressed:bg-accent motion-reduce:transition-none"
      >
        {pressed ? <CheckIcon className="size-4 animate-pop motion-reduce:animate-none" /> : null}
      </span>
    </button>
  );
}

/** Ordre d'affichage des tons : le plus choisi d'abord. */
const TONE_ORDER: readonly ToneKey[] = ["BUDDY", "COACH", "SAGE", "ASSISTANT"];
const POPULAR_TONE: ToneKey = "BUDDY";
const TONE_ICONS: Record<ToneKey, ComponentType<SVGProps<SVGSVGElement>>> = {
  BUDDY: SmileIcon,
  COACH: BoltIcon,
  SAGE: LeafIcon,
  ASSISTANT: ListIcon,
};

/** Délais décalés : chaque cellule ondule à son rythme. */
const CELL_DELAYS = ["", "[animation-delay:-3s]", "[animation-delay:-6s]", "[animation-delay:-8s]"];

/**
 * Choix du ton : carrousel horizontal de cellules organiques reliées par des fils liquides
 * (effet « gooey »). Les fils qui touchent le ton choisi passent en couleur d'accent.
 */
export function ToneField({
  value,
  onChange,
}: {
  value: ToneKey;
  onChange: (value: ToneKey) => void;
}) {
  const t = useTranslations("profile.options.tone");
  const tStep = useTranslations("onboarding.tone");
  const scrollerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [visible, setVisible] = useState(0);
  const [touched, setTouched] = useState(false);
  const layout = useCellLayout(scrollerRef, cardRefs);

  // À l'ouverture, le ton déjà choisi est amené au centre (sans animation).
  useEffect(() => {
    const scroller = scrollerRef.current;
    const card = cardRefs.current[TONE_ORDER.indexOf(value)];
    if (!scroller || !card) return;
    scroller.scrollLeft = card.offsetLeft - (scroller.clientWidth - card.offsetWidth) / 2;
    // Une seule fois au montage : ensuite, c'est l'utilisateur qui fait défiler.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onScroll() {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const center = scroller.scrollLeft + scroller.clientWidth / 2;
    let closest = 0;
    let distance = Infinity;
    cardRefs.current.forEach((card, index) => {
      if (!card) return;
      const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
      if (d < distance) {
        distance = d;
        closest = index;
      }
    });
    setVisible(closest);
  }

  function select(tone: ToneKey, index: number) {
    setTouched(true);
    onChange(tone);
    cardRefs.current[index]?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }

  const selectedIndex = TONE_ORDER.indexOf(value);

  return (
    <div className="flex flex-col gap-4">
      <div
        ref={scrollerRef}
        role="group"
        aria-label={tStep("title")}
        onScroll={onScroll}
        className="relative isolate -mx-5 flex snap-x snap-mandatory scroll-px-5 [scrollbar-width:none] gap-9 overflow-x-auto scroll-smooth px-5 py-3 [&::-webkit-scrollbar]:hidden"
      >
        <CellThreads
          layout={layout}
          links={layout ? neighbourLinks(layout.cells) : []}
          isActive={([i, j]) => i === selectedIndex || j === selectedIndex}
        />

        {TONE_ORDER.map((tone, index) => {
          const pressed = value === tone;
          const Icon = TONE_ICONS[tone];
          return (
            <button
              key={tone}
              ref={(node) => {
                cardRefs.current[index] = node;
              }}
              type="button"
              aria-pressed={pressed}
              onClick={() => select(tone, index)}
              className={cn(
                "group relative flex min-h-60 w-[78%] max-w-72 shrink-0 snap-center flex-col justify-between gap-6 border bg-surface p-7 text-left",
                "animate-cell rounded-cell",
                CELL_DELAYS[index % CELL_DELAYS.length],
                "transition-[border-color,background-color] duration-200",
                "border-border hover:border-fg/20 aria-pressed:border-accent",
                "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                "motion-reduce:animate-none motion-reduce:transition-none",
              )}
            >
              {/* Teinte de sélection (le fond reste opaque pour masquer les attaches des fils). */}
              <span
                aria-hidden
                className={cn(
                  "absolute inset-0 -z-0 rounded-[inherit] bg-accent/0 transition-colors group-aria-pressed:bg-accent/8 motion-reduce:transition-none",
                  touched && pressed && "animate-squish-in motion-reduce:animate-none",
                )}
              />
              <span className="relative flex flex-col gap-4">
                <span className="flex items-center justify-between">
                  <Icon className="size-6 text-accent" />
                  <span
                    aria-hidden
                    className="grid size-6 place-items-center rounded-full border border-border text-on-accent transition-colors group-aria-pressed:border-accent group-aria-pressed:bg-accent motion-reduce:transition-none"
                  >
                    {pressed ? (
                      <CheckIcon className="size-4 animate-pop motion-reduce:animate-none" />
                    ) : null}
                  </span>
                </span>
                <span className="flex flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-2xl font-semibold tracking-tight">
                      {t(`${tone}.name`)}
                    </span>
                    {tone === POPULAR_TONE ? (
                      <span className="rounded-full bg-accent/12 px-2.5 py-0.5 text-xs font-medium text-accent">
                        {tStep("popular")}
                      </span>
                    ) : null}
                  </span>
                  <span className="text-sm text-muted">{t(`${tone}.description`)}</span>
                </span>
              </span>
              <span className="relative text-[1.0625rem] leading-relaxed text-soft">
                <span className="sr-only">{tStep("exampleLabel")} : </span>
                {t(`${tone}.example`)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Position dans le carrousel (décoratif : chaque carte est déjà accessible au clavier). */}
      <div aria-hidden className="flex justify-center gap-1.5">
        {TONE_ORDER.map((tone, index) => (
          <span
            key={tone}
            className={cn(
              "h-1.5 rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none",
              index === visible ? "w-5 bg-accent" : "w-1.5 bg-fg/20",
            )}
          />
        ))}
      </div>
    </div>
  );
}

const TONE_TEXT: Record<ModuleTone, string> = {
  read: "text-module-read",
  food: "text-module-food",
  trip: "text-module-trip",
  sport: "text-module-sport",
  routine: "text-module-routine",
  budget: "text-module-budget",
};

/** Pastille d'icône aux couleurs du module. */
const TONE_PASTILLE: Record<ModuleTone, string> = {
  read: "bg-module-read/14 text-module-read",
  food: "bg-module-food/14 text-module-food",
  trip: "bg-module-trip/14 text-module-trip",
  sport: "bg-module-sport/14 text-module-sport",
  routine: "bg-module-routine/14 text-module-routine",
  budget: "bg-module-budget/14 text-module-budget",
};

export function moduleToneText(tone: ModuleTone): string {
  return TONE_TEXT[tone];
}

export function ModulesField({
  value,
  onChange,
}: {
  value: ModuleKey[];
  onChange: (value: ModuleKey[]) => void;
}) {
  const messages = useMessages();
  const tStep = useTranslations("onboarding.modules");
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const layout = useCellLayout(containerRef, cardRefs);
  const isOn = (index: number) => {
    const key = MODULE_LIST[index]?.key;
    return key !== undefined && value.includes(key);
  };

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label={tStep("title")}
      className="relative isolate grid gap-6 sm:grid-cols-2"
    >
      {/* Les modules sont tous reliés ; un fil s'allume quand ses deux modules sont activés. */}
      <CellThreads
        layout={layout}
        links={layout ? neighbourLinks(layout.cells) : []}
        isActive={([i, j]) => isOn(i) && isOn(j)}
      />
      {MODULE_LIST.map((module, index) => {
        const pressed = value.includes(module.key);
        const Icon = module.icon;
        return (
          <SelectCard
            key={module.key}
            ref={(node) => {
              cardRefs.current[index] = node;
            }}
            cellIndex={index}
            pressed={pressed}
            onClick={() =>
              onChange(pressed ? value.filter((k) => k !== module.key) : [...value, module.key])
            }
          >
            <span
              className={cn(
                "grid size-12 shrink-0 place-items-center rounded-full",
                TONE_PASTILLE[module.tone],
              )}
            >
              <Icon className="size-6" />
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="font-display text-lg font-semibold tracking-tight">
                {lookupMessage(messages, `registry.${module.key}.name`)}
              </span>
              <span className="text-sm leading-snug text-muted">
                {lookupMessage(messages, `registry.${module.key}.description`)}
              </span>
            </span>
          </SelectCard>
        );
      })}
    </div>
  );
}
