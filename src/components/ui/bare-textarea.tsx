"use client";

import { useState, type ComponentProps } from "react";

import { cn } from "@/lib/utils";

type BareTextareaProps = Omit<ComponentProps<"textarea">, "id"> & {
  id: string;
  /** Lu par les lecteurs d'écran (le titre de l'écran sert de label visible). */
  label: string;
};

/**
 * Zone d'écriture « page blanche » : fond noir, sans cadre, grand texte.
 * Tant qu'elle est vide et inactive, un curseur clignote devant le texte d'exemple
 * pour montrer qu'on peut écrire ; une fois active, c'est le vrai curseur (vert).
 */
export function BareTextarea({
  id,
  label,
  className,
  defaultValue,
  onChange,
  onFocus,
  onBlur,
  ...props
}: BareTextareaProps) {
  const [focused, setFocused] = useState(false);
  const [empty, setEmpty] = useState(!defaultValue);

  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      {empty && !focused ? (
        <span
          aria-hidden
          className="pointer-events-none absolute top-[0.3em] left-0 h-[1.15em] w-0.5 animate-caret rounded-full bg-accent text-2xl motion-reduce:animate-none"
        />
      ) : null}
      <textarea
        id={id}
        defaultValue={defaultValue}
        onChange={(event) => {
          setEmpty(event.target.value === "");
          onChange?.(event);
        }}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        className={cn(
          "w-full resize-none border-0 bg-transparent p-0 pl-2 font-display text-2xl leading-snug text-fg caret-accent",
          "outline-none placeholder:text-muted/70",
          className,
        )}
        {...props}
      />
    </div>
  );
}
