"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, useTransition, type KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { ArrowRightIcon, CheckIcon } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/sheet";
import { BareTextarea } from "@/components/ui/bare-textarea";
import { cancelDump, confirmDump, createDump, type DumpActionError } from "@/lib/actions/dump";
import type { ModuleSuggestion } from "@/lib/ai/dump/run";
import { MAX_INPUT_LENGTH, proposedActionSchema } from "@/lib/ai/dump/schemas";
import { cn } from "@/lib/utils";

import { ActionCard, toDraft, type DraftAction } from "./action-card";
import { ModuleOffers } from "./module-offer";
import { SuggestionCard } from "./suggestion-card";

type Phase =
  | { kind: "compose" }
  | {
      kind: "review";
      dumpId: string;
      drafts: DraftAction[];
      dropped: number;
      modules: ModuleSuggestion[];
    }
  | { kind: "empty"; modules: ModuleSuggestion[] };

type DumpDialogProps = {
  open: boolean;
  onClose: () => void;
  /** Appelé après une validation réussie, avec le nombre d'éléments rangés. */
  onConfirmed: (count: number) => void;
  /** Texte venu d'ailleurs (ex. check-in du soir), analysé dès l'ouverture. */
  prefill?: DumpPrefill | null;
};

export type DumpPrefill = {
  /** Identifiant de la demande : un nouveau texte relance l'analyse. */
  id: number;
  text: string;
  /** Le dump est créé (avant validation) : ex. relier le check-in au dump. */
  onDumpCreated?: (dumpId: string) => void;
};

/**
 * Le dump : bottom sheet sur mobile, modale au centre sur desktop (<dialog> natif :
 * focus piégé, Échap, fond inerte). Le texte saisi n'est jamais perdu : il reste
 * dans le champ en cas d'erreur, et tant que l'utilisateur n'a pas validé ou annulé.
 */
export function DumpDialog({ open, onClose, onConfirmed, prefill }: DumpDialogProps) {
  const t = useTranslations("dump");
  const router = useRouter();
  const titleId = useId();
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<Phase>({ kind: "compose" });
  const [error, setError] = useState<DumpActionError | null>(null);
  const [analyzing, startAnalyzing] = useTransition();
  const [confirming, startConfirming] = useTransition();

  const busy = analyzing || confirming;
  const trimmed = text.trim();

  function errorMessage(code: DumpActionError) {
    return code === "too_long"
      ? t("errors.too_long", { max: MAX_INPUT_LENGTH })
      : t(`errors.${code}`);
  }

  function analyze(value = trimmed, onDumpCreated?: (dumpId: string) => void) {
    if (!value || busy) return;
    setError(null);
    startAnalyzing(async () => {
      const result = await createDump({ text: value });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onDumpCreated?.(result.dumpId);
      setPhase(
        result.actions.length > 0
          ? {
              kind: "review",
              dumpId: result.dumpId,
              drafts: result.actions.map(toDraft),
              dropped: result.dropped,
              modules: result.moduleSuggestions,
            }
          : { kind: "empty", modules: result.moduleSuggestions },
      );
    });
  }

  // Texte transmis (check-in) : affiché dans le champ et analysé une seule fois.
  const handledPrefill = useRef<number | null>(null);
  useEffect(() => {
    if (!open || !prefill || handledPrefill.current === prefill.id) return;
    handledPrefill.current = prefill.id;
    const value = prefill.text.trim().slice(0, MAX_INPUT_LENGTH);
    setText(value);
    setPhase({ kind: "compose" });
    analyze(value, prefill.onDumpCreated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, prefill]);

  function onComposeKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      analyze();
    }
  }

  function backToText() {
    if (phase.kind === "review") void cancelDump(phase.dumpId);
    setError(null);
    setPhase({ kind: "compose" });
  }

  /** Module activé depuis une suggestion : on relance le rangement du même texte. */
  function onModuleEnabled() {
    if (phase.kind === "review") void cancelDump(phase.dumpId);
    router.refresh();
    analyze();
  }

  function cancelAll() {
    if (phase.kind === "review") void cancelDump(phase.dumpId);
    setText("");
    setError(null);
    setPhase({ kind: "compose" });
    onClose();
  }

  function confirmAll() {
    if (phase.kind !== "review" || busy) return;
    const { dumpId, drafts } = phase;
    setError(null);
    startConfirming(async () => {
      const result = await confirmDump(dumpId, drafts);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setText("");
      setPhase({ kind: "compose" });
      onClose();
      onConfirmed(result.count + result.profileUpdates);
    });
  }

  const drafts = phase.kind === "review" ? phase.drafts : [];
  const allValid = drafts.every((draft) => proposedActionSchema.safeParse(draft).success);

  function setDrafts(next: DraftAction[]) {
    if (phase.kind === "review") setPhase({ ...phase, drafts: next });
  }

  const title = phase.kind === "review" ? t("reviewTitle") : t("title");

  const footer = analyzing ? null : phase.kind === "compose" ? (
    <Button size="lg" onClick={() => analyze()} disabled={!trimmed} className="sm:min-w-44">
      {t("submit")}
      <ArrowRightIcon className="transition-transform duration-200 group-hover/button:translate-x-1 motion-reduce:transition-none" />
    </Button>
  ) : phase.kind === "empty" ? (
    <Button size="lg" variant="secondary" onClick={backToText}>
      {t("editText")}
    </Button>
  ) : (
    <>
      <Button variant="ghost" size="lg" onClick={cancelAll} disabled={busy}>
        {t("cancel")}
      </Button>
      <Button variant="secondary" size="lg" onClick={backToText} disabled={busy}>
        {t("editText")}
      </Button>
      <Button
        size="lg"
        onClick={confirmAll}
        disabled={drafts.length === 0 || !allValid}
        loading={confirming}
        className="sm:min-w-44"
      >
        <CheckIcon />
        {t("confirmAll")}
      </Button>
    </>
  );

  return (
    <Sheet open={open} onClose={onClose} title={title} busy={busy} footer={footer}>
      {error ? (
        <p
          role="alert"
          className="mb-4 animate-rise rounded-bubble-sm bg-danger/10 px-4 py-3 text-sm text-danger motion-reduce:animate-none"
        >
          {errorMessage(error)}
        </p>
      ) : null}

      {analyzing ? (
        <div
          role="status"
          className="flex animate-rise flex-col items-center gap-6 py-12 text-center motion-reduce:animate-none"
        >
          <FluidEntity size="lg" listening />
          <p className="text-soft">{t("analyzing")}</p>
        </div>
      ) : phase.kind === "compose" ? (
        <div className="flex flex-col gap-2">
          {/* Page blanche : on écrit directement, sans cadre ni fond. */}
          <BareTextarea
            id={`${titleId}-input`}
            label={t("inputLabel")}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={onComposeKeyDown}
            maxLength={MAX_INPUT_LENGTH}
            placeholder={t("placeholder")}
            rows={6}
            autoFocus
            className="min-h-48"
          />
          <p
            className={cn(
              "self-end text-xs tabular-nums transition-colors",
              text.length > MAX_INPUT_LENGTH * 0.9 ? "text-danger" : "text-muted",
            )}
          >
            {t("counter", { count: text.length, max: MAX_INPUT_LENGTH })}
          </p>
        </div>
      ) : phase.kind === "empty" ? (
        phase.modules.length > 0 ? (
          <div className="flex animate-rise flex-col gap-4 motion-reduce:animate-none">
            <p className="text-soft">{t("moduleOffer.intro")}</p>
            <ModuleOffers suggestions={phase.modules} onEnabled={onModuleEnabled} />
          </div>
        ) : (
          <div className="flex animate-rise flex-col items-center gap-6 py-8 text-center motion-reduce:animate-none">
            <FluidEntity size="md" />
            <p className="max-w-sm text-pretty text-soft">{t("empty")}</p>
          </div>
        )
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-soft">{t("reviewHint")}</p>
          {phase.modules.length > 0 ? (
            <ModuleOffers suggestions={phase.modules} onEnabled={onModuleEnabled} />
          ) : null}
          {phase.dropped > 0 ? (
            <p className="text-sm text-muted">{t("dropped", { count: phase.dropped })}</p>
          ) : null}
          {drafts.length > 0 ? (
            <ul className="flex flex-col gap-3 [&>*]:[animation-fill-mode:both] [&>*:nth-child(2)]:[animation-delay:60ms] [&>*:nth-child(3)]:[animation-delay:120ms] [&>*:nth-child(4)]:[animation-delay:180ms]">
              {drafts.map((draft, index) => {
                const Card = draft.tool === "suggestProfileUpdate" ? SuggestionCard : ActionCard;
                return (
                  <Card
                    key={draft.id}
                    draft={draft}
                    onChange={(next) => setDrafts(drafts.map((d, i) => (i === index ? next : d)))}
                    onRemove={() => setDrafts(drafts.filter((_, i) => i !== index))}
                  />
                );
              })}
            </ul>
          ) : (
            <p className="py-6 text-center text-soft">{t("allDeleted")}</p>
          )}
        </div>
      )}
    </Sheet>
  );
}
