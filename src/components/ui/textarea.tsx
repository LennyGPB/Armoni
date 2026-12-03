import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { FieldDescription, fieldClasses } from "./input";

export type TextareaProps = Omit<ComponentProps<"textarea">, "id"> & {
  id: string;
  label: string;
  /** Label présent pour les lecteurs d'écran mais masqué visuellement. */
  hideLabel?: boolean;
  hint?: string;
  error?: string;
};

export function Textarea({
  id,
  label,
  hideLabel,
  hint,
  error,
  className,
  ...props
}: TextareaProps) {
  const descriptionId = error || hint ? `${id}-description` : undefined;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={cn("text-sm font-medium text-soft", hideLabel && "sr-only")}>
        {label}
      </label>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={descriptionId}
        className={cn(fieldClasses, "min-h-24 resize-none py-3", className)}
        {...props}
      />
      {descriptionId ? <FieldDescription id={descriptionId} hint={hint} error={error} /> : null}
    </div>
  );
}
