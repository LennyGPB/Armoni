import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { FieldDescription, fieldClasses } from "./input";

export type SelectProps = Omit<ComponentProps<"select">, "id"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  options: ReadonlyArray<{ value: string; label: string }>;
};

/** Select natif (meilleure ergonomie mobile), habillé comme les autres champs. */
export function Select({ id, label, hint, error, options, className, ...props }: SelectProps) {
  const descriptionId = error || hint ? `${id}-description` : undefined;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-soft">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={descriptionId}
        className={cn(fieldClasses, "h-12", className)}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {descriptionId ? <FieldDescription id={descriptionId} hint={hint} error={error} /> : null}
    </div>
  );
}
