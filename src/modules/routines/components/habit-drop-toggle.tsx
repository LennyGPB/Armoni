import { BlobCheck } from "@/components/ui/blob-check";

/** Case à cocher d'une habitude (Routines) : un petit blob. À placer dans un bouton `group`. */
export function HabitDropToggle({ done }: { done: boolean }) {
  return <BlobCheck tone="routine" done={done} />;
}
