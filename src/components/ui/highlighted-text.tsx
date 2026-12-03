import { parseHighlights } from "@/lib/profile/highlight";

/** Texte avec ses mots importants surlignés en vert (marqueurs **…** posés par l'IA). */
export function HighlightedText({ text }: { text: string }) {
  return (
    <>
      {parseHighlights(text).map((segment, index) =>
        segment.highlight ? (
          <mark
            key={index}
            className="rounded-md bg-accent/15 [box-decoration-break:clone] px-1 font-medium text-accent"
          >
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}
