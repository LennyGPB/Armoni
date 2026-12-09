"use client";

import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";

import { BareTextarea } from "@/components/ui/bare-textarea";
import { Button } from "@/components/ui/button";
import { ChipGroup } from "@/components/ui/chip-group";
import { PencilIcon, TrashIcon } from "@/components/ui/icons";
import { ToneBlock } from "@/components/ui/tone-block";

import { addBookNote, deleteBookNote } from "../actions";
import { NOTE_KINDS, type BookNoteKindKey } from "../types";

type Note = {
  id: string;
  kind: BookNoteKindKey;
  content: string;
  page: number | null;
  createdAt: Date;
};

/** Notes et citations d'un livre : la liste, puis un champ pour en ajouter une. */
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
    <ToneBlock
      tone="read"
      icon={PencilIcon}
      title={t("notes")}
      titleId={`${uid}-title`}
      aside={
        notes.length > 0 ? (
          <span className="text-sm text-muted tabular-nums">{notes.length}</span>
        ) : undefined
      }
      className="flex flex-col gap-4 pb-4"
    >
      {notes.length > 0 ? (
        <ul className="flex flex-col divide-y divide-fg/8">
          {notes.map((note) => (
            <li
              key={note.id}
              className="flex animate-rise items-start gap-3 py-3 motion-reduce:animate-none"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <p
                  className={
                    note.kind === "QUOTE"
                      ? "font-display text-lg leading-snug text-fg italic"
                      : "text-fg"
                  }
                >
                  {note.kind === "QUOTE" ? `« ${note.content} »` : note.content}
                </p>
                <p className="text-xs text-muted">
                  {note.page ? `${t("notePage")} ${note.page} · ` : ""}
                  {format.dateTime(note.createdAt, "short")}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("deleteNote")}
                className="-mr-2 text-muted"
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
      ) : null}

      {/* Ajout : on écrit directement, le type et le bouton viennent ensuite. */}
      <div key={formKey} className="flex flex-col gap-3">
        <BareTextarea
          id={`${uid}-note`}
          label={t("notePlaceholder")}
          placeholder={t("notePlaceholder")}
          rows={2}
          maxLength={1000}
          onChange={(event) => setContent(event.target.value)}
        />
        {content.trim() ? (
          <div className="flex animate-rise items-center justify-between gap-3 motion-reduce:animate-none">
            <ChipGroup
              legend={t("notes")}
              hideLegend
              options={NOTE_KINDS.map((value) => ({ value, label: tKinds(value) }))}
              value={[kind]}
              onChange={(next) => setKind(NOTE_KINDS.find((value) => value === next[0]) ?? kind)}
            />
            <Button size="sm" onClick={add} loading={pending}>
              {t("addNote")}
            </Button>
          </div>
        ) : null}
      </div>
    </ToneBlock>
  );
}
