import { cn } from "@/lib/utils";

/** Intitulé d'une question (onboarding, profil) : même hiérarchie partout. */
export function QuestionHeader({
  id,
  label,
  hint,
  className,
}: {
  id?: string;
  label: string;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <p id={id} className="font-display text-lg font-semibold tracking-tight text-fg">
        {label}
      </p>
      {hint ? <p className="text-sm text-muted">{hint}</p> : null}
    </div>
  );
}
