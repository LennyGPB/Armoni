"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { InlineMarkdown } from "@/components/ui/inline-markdown";
import { cn } from "@/lib/utils";

/** Texte long (Markdown en ligne : gras, italique) replié sur 4 lignes, avec « Lire la suite ». */
export function ExpandableText({ text }: { text: string }) {
  const t = useTranslations("reading.detail");
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <p className={cn("leading-relaxed whitespace-pre-line text-soft", !open && "line-clamp-4")}>
        <InlineMarkdown text={text} />
      </p>
      {text.length > 240 ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="self-start rounded-full text-sm font-medium text-module-read outline-none hover:underline focus-visible:outline-2 focus-visible:outline-accent"
        >
          {open ? t("showLess") : t("showMore")}
        </button>
      ) : null}
    </div>
  );
}
