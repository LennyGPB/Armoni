import { LiquidTube } from "@/components/ui/liquid-tube";

/** Jauge d'étapes de l'onboarding : le tube liquide, avec un rebond à chaque étape. */
export function StepProgress({
  value,
  max,
  label,
  className,
}: {
  value: number;
  max: number;
  label: string;
  className?: string;
}) {
  const percent = max > 0 ? (value / max) * 100 : 0;
  return <LiquidTube percent={percent} label={label} bounceKey={value} className={className} />;
}
