import { InlineMarkdown } from "@/components/ui/inline-markdown";

/** Réponse du cerveau : paragraphes et listes « - », gras/italique en ligne (sans HTML injecté). */
export function AnswerText({ text }: { text: string }) {
  const blocks: { type: "p" | "ul"; lines: string[] }[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) {
      blocks.push({ type: "p", lines: [] });
      continue;
    }
    const item = /^[-•*]\s+(.*)$/.exec(line);
    const type = item ? "ul" : "p";
    const last = blocks.at(-1);
    const content = item ? item[1] : line;
    if (last && last.type === type && (type === "ul" || last.lines.length === 0))
      last.lines.push(content);
    else blocks.push({ type, lines: [content] });
  }

  return (
    <div className="flex flex-col gap-2.5">
      {blocks
        .filter((block) => block.lines.length > 0)
        .map((block, index) =>
          block.type === "ul" ? (
            <ul key={index} className="flex flex-col gap-1.5">
              {block.lines.map((line, i) => (
                <li key={i} className="flex gap-2.5">
                  <span
                    aria-hidden
                    className="mt-[0.6em] size-1.5 shrink-0 rotate-45 rounded-drop bg-accent"
                  />
                  <span>
                    <InlineMarkdown text={line} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p key={index}>
              <InlineMarkdown text={block.lines.join(" ")} />
            </p>
          ),
        )}
    </div>
  );
}
