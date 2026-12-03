import { cn } from "@/lib/utils";

export type SegmentedOption<T extends string> = { value: T; label: string };

type SegmentedControlProps<T extends string> = {
  legend: string;
  name: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
  className?: string;
};

/** Groupe de boutons radio natifs (clavier et lecteurs d'écran gérés par le navigateur). */
export function SegmentedControl<T extends string>({
  legend,
  name,
  value,
  options,
  onChange,
  className,
}: SegmentedControlProps<T>) {
  return (
    <fieldset className={className}>
      <legend className="mb-3 text-sm font-medium text-soft">{legend}</legend>
      <div className="flex w-full gap-1 rounded-bubble-sm border border-border bg-surface p-1 sm:w-fit">
        {options.map((option) => (
          <label key={option.value} className="flex-1 sm:flex-none">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span
              className={cn(
                "flex h-9 cursor-pointer items-center justify-center rounded-bubble-sm px-4 text-sm font-medium text-muted",
                "transition-colors hover:text-fg motion-reduce:transition-none",
                "peer-checked:bg-bg peer-checked:text-fg",
                "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-accent",
              )}
            >
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
