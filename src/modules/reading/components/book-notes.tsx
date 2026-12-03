"use client";

import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";

import { BareTextarea } from "@/components/ui/bare-textarea";
import { Button } from "@/components/ui/button";
import { ChipGroup } from "@/components/ui/chip-group";
import { TrashIcon } from "@/components/ui/icons";
import { SectionHeader } from "@/components/ui/section-header";

import { addBookNote, deleteBookNote } from "../actions";
import { NOTE_KINDS, type BookNoteKindKey } from "../types";

type Note = {
  id: string;
  kind: BookNoteKindKey;
  content: string;
  page: number | null;
  createdAt: Date;
};

/** Notes et citations d'un livre : liste + ajout manuel. */
export function BookNotes({ bookId, notes }: { bookId: string; notes: Note[] }) {
  const t = useTranslations("reading.detail");
  const tKinds = useTranslations("dump.noteKinds");
  const format = useFormatter();
  const router = useRouter();
  const uid = useId();
  const [kind, setKind] = useState<BookNoteKindKey>("QUOTE");
  const [content, setContent] = useState("");
  const [formKey, setFormKey] = useState(0);
  const [pending, start] = useTransition();

  function add() {
    if (!content.trim()) return;
    start(async () => {
      const result = await addBookNote({ bookId, kind, content, page: null });
      if (result.ok) {
        setContent("");
        setFormKey((k) => k + 1);
        router.refresh();
      }
    });
  }

  return (
    <section aria-labelledby={`${uid}-title`} className="flex flex-col gap-5">
      <SectionHeader
        id={`${uid}-title`}
        title={t("notes")}
        action={
          notes.length > 0 ? (
            <span className="text-sm text-muted tabular-nums">{notes.length}</span>
          ) : undefined
        }
      />

      <div
        key={formKey}
        className="flex flex-col gap-4 rounded-[1.75rem] border border-border bg-surface/70 p-5 inset-shadow-glass backdrop-blur-md"
      >
        <ChipGroup
          legend={t("notes")}
          hideLegend
          options={NOTE_KINDS.map((value) => ({ value, label: tKinds(value) }))}
          value={[kind]}
          onChange={(next) => setKind(NOTE_KINDS.find((value) => value === next[0]) ?? kind)}
        />
        <BareTextarea
          id={`${uid}-note`}
          label={t("notePlaceholder")}
          placeholder={t("notePlaceholder")}
          rows={3}
          maxLength={1000}
          onChange={(event) => setContent(event.target.value)}
        />
        <Button
          className="self-end"
          size="sm"
          onClick={add}
          disabled={!content.trim()}
          loading={pending}
        >
          {t("addNote")}
        </Button>
      </div>

      {notes.length === 0 ? (
        <p className="text-sm text-muted">{t("noNotes")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {notes.map((note) => (
            <li
              key={note.id}
              className="relative flex animate-rise items-start gap-3 rounded-[1.75rem] border border-border bg-surface/70 p-5 inset-shadow-glass motion-reduce:animate-none"
            >
              {note.kind === "QUOTE" ? (
                <span
                  aria-hidden
                  className="-mt-2 font-display text-5xl leading-none text-module-read select-none"
                >
                  “
                </span>
              ) : null}
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <p
                  className={
                    note.kind === "QUOTE"
                      ? "font-display text-lg leading-snug text-fg italic"
                      : "text-fg"
                  }
                >
                  {note.content}
                </p>
                <p className="text-xs text-muted">
                  {tKinds(note.kind)}
                  {note.page ? ` · ${t("notePage")} ${note.page}` : ""} ·{" "}
                  {format.dateTime(note.createdAt, "short")}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("deleteNote")}
                onClick={() =>
                  start(async () => {
                    await deleteBookNote(note.id);
                    router.refresh();
                  })
                }
              >
                <TrashIcon />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
