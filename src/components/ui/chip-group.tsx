"use client";

import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
  type SVGProps,
} from "react";

import { cn } from "@/lib/utils";

import { CheckIcon } from "./icons";
import { BareInput } from "./bare-input";
import { QuestionHeader } from "./question-header";

export type ChipOption = {
  value: string;
  label: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
};

type ChipGroupProps = {
  /** Intitulé du groupe (titre visible, ou seulement lu si `hideLegend`). */
  legend: string;
  hideLegend?: boolean;
  hint?: string;
  options: readonly ChipOption[];
  /** Valeurs choisies : clés d'options, ou texte libre (option « autre »). */
  value: readonly string[];
  onChange: (value: string[]) => void;
  multiple?: boolean;
  max?: number;
  /** Ajoute une puce « autre » qui ouvre un champ texte libre. */
  other?: { label: string; inputLabel: string; placeholder?: string };
  /**
   * Filtre compact : petites puces sur une seule ligne qui défile à l'horizontale,
   * toutes reliées par un fil liquide, choisies ou non.
   */
  compact?: boolean;
  className?: string;
};

/** Clé interne de la puce « autre » (pour la mesure des positions). */
const OTHER_KEY = "__other__";

/**
 * Puces de choix en pilule, simples : de vrais boutons (`aria-pressed`),
 * utilisables au clavier. Les puces choisies sont reliées, dans l'ordre du choix,
 * par des fils liquides (effet « gooey » : fils et puces fusionnent comme des gouttes).
 */
export function ChipGroup({
  legend,
  hideLegend,
  hint,
  options,
  value,
  onChange,
  multiple = false,
  max,
  other,
  compact = false,
  className,
}: ChipGroupProps) {
  const uid = useId();
  const known = new Set(options.map((option) => option.value));
  const otherValue = value.find((v) => !known.has(v)) ?? "";
  const [otherOpen, setOtherOpen] = useState(otherValue !== "");
  const [touched, setTouched] = useState(false);
  const selectedKnown = value.filter((v) => known.has(v));
  const count = selectedKnown.length + (otherOpen && otherValue ? 1 : 0);
  const full = multiple && max !== undefined && count >= max;

  // Ordre de sélection des puces visibles (pour tracer les fils).
  const selectedKeys = [...selectedKnown, ...(otherOpen ? [OTHER_KEY] : [])];

  function withOther(keys: string[], text: string, open: boolean): string[] {
    return open && text.trim() ? [...keys, text] : keys;
  }

  function toggle(option: string) {
    setTouched(true);
    const selected = selectedKnown.includes(option);
    if (!multiple) {
      setOtherOpen(false);
      onChange(selected ? [] : [option]);
      return;
    }
    if (selected) {
      onChange(
        withOther(
          selectedKnown.filter((v) => v !== option),
          otherValue,
          otherOpen,
        ),
      );
    } else if (!full) {
      onChange(withOther([...selectedKnown, option], otherValue, otherOpen));
    }
  }

  function toggleOther() {
    setTouched(true);
    if (otherOpen) {
      setOtherOpen(false);
      onChange(selectedKnown);
      return;
    }
    if (full) return;
    setOtherOpen(true);
    if (!multiple) onChange([]);
  }

  return (
    <div
      role="group"
      aria-labelledby={`${uid}-legend`}
      className={cn("flex flex-col gap-4", className)}
    >
      <QuestionHeader
        id={`${uid}-legend`}
        label={legend}
        hint={hint}
        className={hideLegend ? "sr-only" : undefined}
      />
      <GooeyChips
        selectedKeys={selectedKeys}
        chain={compact ? options.map((option) => option.value) : undefined}
        animate={touched}
      >
        {(register) => (
          <>
            {options.map((option) => {
              const pressed = selectedKnown.includes(option.value);
              const Icon = option.icon;
              return (
                <ChipButton
                  key={option.value}
                  ref={register(option.value)}
                  pressed={pressed}
                  compact={compact}
                  animate={touched}
                  disabled={!pressed && full}
                  onClick={() => toggle(option.value)}
                >
                  {Icon ? <Icon className="size-5" /> : null}
                  {option.label}
                </ChipButton>
              );
            })}
            {other ? (
              <ChipButton
                ref={register(OTHER_KEY)}
                pressed={otherOpen}
                animate={touched}
                disabled={!otherOpen && full}
                onClick={toggleOther}
              >
                {other.label}
              </ChipButton>
            ) : null}
          </>
        )}
      </GooeyChips>
      {other && otherOpen ? (
        <div className="animate-rise motion-reduce:animate-none">
          <BareInput
            id={`${uid}-other`}
            label={other.inputLabel}
            placeholder={other.placeholder}
            defaultValue={otherValue}
            maxLength={60}
            autoFocus
            onChange={(event) => onChange(withOther(selectedKnown, event.target.value, true))}
          />
        </div>
      ) : null}
    </div>
  );
}

type Box = { key: string; x: number; y: number; w: number; h: number };

/**
 * Calque liquide sous les puces : une forme par puce choisie + un fil entre puces consécutives,
 * fusionnés par un filtre SVG « gooey » (flou + seuil alpha). Les puces restent de vrais boutons
 * au-dessus ; ce calque est purement décoratif.
 */
function GooeyChips({
  selectedKeys,
  chain,
  animate,
  children,
}: {
  selectedKeys: string[];
  /** Mode filtre : toutes les puces, dans l'ordre, reliées entre voisines. */
  chain?: string[];
  animate: boolean;
  children: (register: (key: string) => (node: HTMLButtonElement | null) => void) => ReactNode;
}) {
  const filterId = `goo${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const containerRef = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLButtonElement>());
  const [boxes, setBoxes] = useState<Box[] | null>(null);
  const [chainBoxes, setChainBoxes] = useState<Box[]>([]);
  const selectionKey = selectedKeys.join("|");
  const chainKey = chain?.join("|") ?? "";

  const register = useCallback(
    (key: string) => (node: HTMLButtonElement | null) => {
      if (node) nodes.current.set(key, node);
      else nodes.current.delete(key);
    },
    [],
  );

  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    // Positions relatives au conteneur (`relative`), y compris la partie hors écran quand il défile.
    const boxesOf = (keys: string[]) =>
      keys.flatMap((key) => {
        const node = nodes.current.get(key);
        return node
          ? [
              {
                key,
                x: node.offsetLeft,
                y: node.offsetTop,
                w: node.offsetWidth,
                h: node.offsetHeight,
              },
            ]
          : [];
      });
    setBoxes(boxesOf(selectionKey ? selectionKey.split("|") : []));
    setChainBoxes(boxesOf(chainKey ? chainKey.split("|") : []));
  }, [selectionKey, chainKey]);

  // Positions mesurées après rendu, et à chaque changement de taille (rotation, police, retour à la ligne).
  useLayoutEffect(() => {
    measure();
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [measure]);

  const center = (box: Box) => ({ x: box.x + box.w / 2, y: box.y + box.h / 2 });

  // Fils, dans le même calque liquide que les puces choisies (ils fusionnent avec elles) :
  // en mode filtre, toutes les puces voisines ; sinon, les puces choisies dans l'ordre du choix.
  const threadPairs: [Box, Box][] = chain
    ? chainBoxes.slice(1).map((box, index): [Box, Box] => [chainBoxes[index], box])
    : (boxes ?? []).slice(1).map((box, index): [Box, Box] => [(boxes ?? [])[index], box]);

  return (
    <div
      ref={containerRef}
      data-goo={boxes ? "on" : "off"}
      className={cn(
        "group/chips relative isolate flex",
        chain
          ? "-mx-5 [scrollbar-width:none] gap-4 overflow-x-auto px-5 py-1.5 md:-mx-8 md:px-8 [&::-webkit-scrollbar]:hidden"
          : "flex-wrap gap-2",
      )}
    >
      {boxes ? (
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 size-full overflow-visible text-accent"
        >
          <defs>
            <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10"
                result="goo"
              />
              <feComposite in="SourceGraphic" in2="goo" operator="atop" />
            </filter>
          </defs>
          <g filter={`url(#${filterId})`} fill="currentColor">
            {/* Fils : une courbe douce entre chaque puce et la suivante dans l'ordre du choix. */}
            {threadPairs.map(([from, box]) => {
              const a = center(from);
              const b = center(box);
              const midY = (a.y + b.y) / 2;
              return (
                <path
                  key={`${from.key}>${box.key}`}
                  d={`M${a.x} ${a.y}C${a.x} ${midY} ${b.x} ${midY} ${b.x} ${b.y}`}
                  pathLength={1}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={9}
                  strokeLinecap="round"
                  className={cn(
                    "[stroke-dasharray:1]",
                    animate && "animate-draw motion-reduce:animate-none",
                  )}
                />
              );
            })}
            {/* Corps liquides des puces choisies. */}
            {boxes.map((box) => (
              <rect
                key={box.key}
                x={box.x}
                y={box.y}
                width={box.w}
                height={box.h}
                rx={box.h / 2}
                className={cn(
                  "origin-center [transform-box:fill-box]",
                  animate && "animate-pop motion-reduce:animate-none",
                )}
              />
            ))}
          </g>
        </svg>
      ) : null}
      {children(register)}
    </div>
  );
}

type ChipButtonProps = {
  pressed: boolean;
  /** Petite puce de filtre (sans coche). */
  compact?: boolean;
  /** Animations seulement après une interaction (pas au premier affichage). */
  animate?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
  ref?: (node: HTMLButtonElement | null) => void;
};

export function ChipButton({
  pressed,
  compact = false,
  animate = false,
  disabled,
  onClick,
  children,
  className,
  ref,
}: ChipButtonProps) {
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "relative inline-flex shrink-0 items-center gap-2 rounded-full border font-medium whitespace-nowrap",
        compact ? "h-9 px-4 text-sm" : "min-h-12 px-5 text-[0.9375rem]",
        "transition-[border-color,background-color,color,opacity] duration-200 ease-out",
        "border-border bg-surface text-soft hover:border-fg/25 hover:text-fg",
        // Sélectionnée : fond d'accent ; quand le calque liquide est prêt, c'est lui qui dessine le fond.
        "aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-on-accent",
        "group-data-[goo=on]/chips:aria-pressed:border-transparent group-data-[goo=on]/chips:aria-pressed:bg-transparent",
        "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        "disabled:cursor-not-allowed disabled:opacity-35",
        animate && !pressed && "animate-squish-out",
        "motion-reduce:animate-none motion-reduce:transition-none",
        className,
      )}
    >
      {pressed && !compact ? (
        <CheckIcon aria-hidden className="-ml-1 size-4 animate-pop motion-reduce:animate-none" />
      ) : null}
      {children}
    </button>
  );
}
