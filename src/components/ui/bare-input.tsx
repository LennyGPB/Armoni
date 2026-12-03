"use client";

import { useState, type ComponentProps } from "react";

import { cn } from "@/lib/utils";

type BareInputProps = Omit<ComponentProps<"input">, "id"> & {
  id: string;
  /** Lu par les lecteurs d'écran (un titre visible sert de label). */
  label: string;
};

/**
 * Champ une ligne « page blanche » : fond noir, sans cadre, grand texte.
 * Tant qu'il est vide et inactif, un curseur clignote devant le texte d'exemple ;
 * une fois actif, c'est le vrai curseur (vert). Version multiligne : BareTextarea.
 */
export function BareInput({
  id,
  label,
  className,
  defaultValue,
  value,
  onChange,
  onFocus,
  onBlur,
  ...props
}: BareInputProps) {
  const [focused, setFocused] = useState(false);
  const [emptyUncontrolled, setEmptyUncontrolled] = useState(!defaultValue);
  const empty = value !== undefined ? value === "" : emptyUncontrolled;

  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      {empty && !focused ? (
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-0 h-7 w-0.5 -translate-y-1/2 animate-caret rounded-full bg-accent motion-reduce:animate-none"
        />
      ) : null}
      <input
        id={id}
        value={value}
        defaultValue={defaultValue}
        onChange={(event) => {
          setEmptyUncontrolled(event.target.value === "");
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
          "h-12 w-full border-0 bg-transparent pl-2 font-display text-2xl text-fg caret-accent outline-none placeholder:text-muted/70",
          className,
        )}
        {...props}
      />
    </div>
  );
}
