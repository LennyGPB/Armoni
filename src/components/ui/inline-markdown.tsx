import { Fragment, type ReactNode } from "react";

/** `***gras italique***`, `**gras**`, `*italique*` (le reste du texte est affiché tel quel). */
const PATTERN = /(\*\*\*[^*\n]+\*\*\*|\*\*[^*\n]+\*\*|\*[^*\s][^*\n]*\*)/g;

/**
 * Affiche le Markdown en ligne d'un texte externe (résumés de livres) : gras et italique.
 * Pas de HTML injecté : chaque morceau devient un élément React.
 */
export function InlineMarkdown({ text }: { text: string }) {
  const parts: ReactNode[] = text.split(PATTERN).map((part, index) => {
    if (part.startsWith("***") && part.endsWith("***") && part.length > 6) {
      return (
        <strong key={index} className="font-semibold text-fg italic">
          {part.slice(3, -3)}
        </strong>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={index} className="font-semibold text-fg">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    // Astérisque orphelin (marqueur jamais refermé) : retiré.
    return <Fragment key={index}>{part.replace(/\*+/g, "")}</Fragment>;
  });
  return <>{parts}</>;
}
