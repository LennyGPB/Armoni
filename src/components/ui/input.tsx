import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export type InputProps = Omit<ComponentProps<"input">, "id"> & {
  /** Obligatoire : relie le label, l'aide et l'erreur au champ. */
  id: string;
  label: string;
  /** Label lu par les lecteurs d'écran mais masqué (un titre visible le remplace). */
  hideLabel?: boolean;
  hint?: string;
  error?: string;
};

/** Styles partagés par Input, Textarea et Select. */
export const fieldClasses = cn(
  "w-full rounded-bubble-sm border border-border bg-surface px-4 text-base text-fg",
  "transition-colors placeholder:text-muted motion-reduce:transition-none",
  "outline-none focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent/40",
  "disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger",
);

export function FieldDescription({
  id,
  hint,
  error,
}: {
  id: string;
  hint?: string;
  error?: string;
}) {
  return (
    <p id={id} className={cn("text-sm", error ? "text-danger" : "text-muted")}>
      {error ?? hint}
    </p>
  );
}

export function Input({ id, label, hideLabel, hint, error, className, ...props }: InputProps) {
  const descriptionId = error || hint ? `${id}-description` : undefined;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={cn("text-sm font-medium text-soft", hideLabel && "sr-only")}>
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={descriptionId}
        className={cn(fieldClasses, "h-12", className)}
        {...props}
      />
      {descriptionId ? <FieldDescription id={descriptionId} hint={hint} error={error} /> : null}
    </div>
  );
}
