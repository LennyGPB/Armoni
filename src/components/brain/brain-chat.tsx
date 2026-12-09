"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import type { BrainStreamEvent } from "@/app/api/brain/route";
import { useCapture } from "@/components/dump/capture-provider";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { ArrowRightIcon } from "@/components/ui/icons";
import { searchBrainAction, type BrainHit } from "@/lib/actions/brain-search";
import { displayText } from "@/lib/brain/answer";
import type { BrainSource, ProposedInstruction } from "@/lib/brain/tools";
import { cn } from "@/lib/utils";

import { AnswerText } from "./answer-text";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources: BrainSource[];
  actions: ProposedInstruction[];
};

/** Bulle de réponse : verre dépoli, coin d'attache vers l'entité. */
const ANSWER_BUBBLE =
  "rounded-4xl rounded-tl-lg bg-surface/70 px-5 py-4 text-[0.9375rem] leading-relaxed text-fg inset-shadow-glass backdrop-blur-xl";

type ErrorKey = "quota" | "network" | "overloaded" | "generic" | "notFound";

type Pending = { question: string; text: string; status: string | null };

const STATUS_KEYS = [
  "search",
  "expenses",
  "budget_status",
  "activity",
  "habits",
  "day_plan",
  "reading",
  "trips",
  "progress",
  "patterns",
  "correlate",
  "propose_actions",
] as const;
type StatusKey = (typeof STATUS_KEYS)[number];
const isStatusKey = (value: string): value is StatusKey =>
  (STATUS_KEYS as readonly string[]).includes(value);

function errorKey(code: string): ErrorKey {
  if (code === "quota") return "quota";
  if (code === "not_found") return "notFound";
  if (code === "overloaded" || code === "rate_limited" || code === "timeout") return "overloaded";
  return "generic";
}

/**
 * « Demande à ton cerveau » : la conversation en flux. La réponse arrive mot à mot (NDJSON),
 * les sources deviennent des liens, et une action proposée s'ouvre dans l'écran de validation
 * du dump (rien ne change sans validation).
 */
export function BrainChat({
  conversationId: initialId,
  initialMessages,
  suggestions,
  remaining: initialRemaining,
  children,
}: {
  conversationId: string | null;
  initialMessages: ChatMessage[];
  suggestions: string[];
  remaining: number;
  /** Montré tant que la conversation est vide (ex. la liste des conversations). */
  children?: ReactNode;
}) {
  const t = useTranslations("brain");
  const capture = useCapture();
  const [conversationId, setConversationId] = useState(initialId);
  const [messages, setMessages] = useState(initialMessages);
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState<{ key: ErrorKey; question: string } | null>(null);
  const [remaining, setRemaining] = useState(initialRemaining);
  const [draft, setDraft] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Recherche instantanée (sans IA) pendant la saisie, tant que la conversation est vide.
  const [hits, setHits] = useState<{ query: string; items: BrainHit[] } | null>(null);
  const searchable = messages.length === 0 && !pending ? draft.trim() : "";
  useEffect(() => {
    if (searchable.length < 2) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const items = await searchBrainAction(searchable).catch(() => []);
      if (!cancelled) setHits({ query: searchable, items });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchable]);
  const results = searchable.length >= 2 && hits ? hits.items : null;

  // Suit la réponse pendant qu'elle s'écrit.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages.length, pending?.text, pending?.status, error]);

  const openActions = (actions: ProposedInstruction[]) => {
    if (actions.length === 0) return;
    capture?.openCapture({ text: actions.map((action) => action.instruction).join("\n") });
  };

  async function ask(question: string) {
    const clean = question.trim();
    if (!clean || pending) return;
    setError(null);
    setDraft("");
    setMessages((list) => [
      ...list,
      { id: `local-${Date.now()}`, role: "user", content: clean, sources: [], actions: [] },
    ]);
    setPending({ question: clean, text: "", status: null });
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/brain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, question: clean }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        setError({ key: errorKey(body?.error ?? "generic"), question: clean });
        if (response.status === 429) setRemaining(0);
        return;
      }
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let finished = false;
      while (!finished) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as BrainStreamEvent;
          if (event.type === "meta") {
            if (!conversationId) {
              setConversationId(event.conversationId);
              // L'adresse suit la conversation (sans recharger la page en cours).
              window.history.replaceState(null, "", `/brain/${event.conversationId}`);
            }
          } else if (event.type === "status") {
            setPending((p) => p && { ...p, status: event.tool });
          } else if (event.type === "text") {
            setPending((p) => p && { ...p, text: p.text + event.text });
          } else if (event.type === "reset") {
            setPending((p) => p && { ...p, text: "" });
          } else if (event.type === "done") {
            const message: ChatMessage = {
              id: event.message.id,
              role: "assistant",
              content: event.message.content,
              sources: event.message.sources as BrainSource[],
              actions: event.message.actions,
            };
            setMessages((list) => [...list, message]);
            setRemaining((count) => Math.max(0, count - 1));
            finished = true;
            // L'action est prête : l'écran de validation s'ouvre tout de suite (une fois).
            openActions(message.actions);
          } else if (event.type === "error") {
            setError({ key: errorKey(event.code), question: clean });
            finished = true;
          }
        }
      }
      if (!finished) setError({ key: "network", question: clean });
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === "AbortError"))
        setError({ key: "network", question: clean });
    } finally {
      abortRef.current = null;
      setPending(null);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void ask(draft);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void ask(draft);
    }
  }

  const empty = messages.length === 0 && !pending;
  const pendingText = pending ? displayText(pending.text) : "";
  const statusLabel =
    pending?.status && isStatusKey(pending.status) ? t(`status.${pending.status}`) : t("thinking");

  const sendButton = pending ? (
    <button
      type="button"
      onClick={() => abortRef.current?.abort()}
      aria-label={t("stop")}
      className="grid size-11 shrink-0 place-items-center rounded-full border border-fg/15 text-fg outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <span aria-hidden className="size-3 rounded-sm bg-fg" />
    </button>
  ) : (
    <button
      type="submit"
      aria-label={t("send")}
      disabled={!draft.trim() || remaining === 0}
      className="group relative grid size-11 shrink-0 place-items-center rounded-full text-on-accent transition-[scale,opacity] duration-200 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-90 disabled:opacity-35"
    >
      <span
        aria-hidden
        className="absolute inset-0 animate-blob rounded-blob bg-accent inset-shadow-button motion-reduce:animate-none"
      />
      <ArrowRightIcon className="relative size-5 -rotate-90" />
    </button>
  );

  // Seulement quand il reste peu de questions aujourd'hui.
  const footnote =
    remaining <= 10 ? (
      <p className="text-[0.6875rem] text-muted">{t("quotaLeft", { count: remaining })}</p>
    ) : null;

  const textarea = (className: string) => (
    <>
      <label htmlFor="brain-input" className="sr-only">
        {t("inputLabel")}
      </label>
      <textarea
        id="brain-input"
        ref={inputRef}
        rows={1}
        value={draft}
        maxLength={1000}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder={t("placeholder")}
        disabled={remaining === 0}
        className={className}
      />
    </>
  );

  return (
    <div className="flex flex-col gap-8">
      {empty ? (
        /* Page blanche : juste le champ, sans fond, puis les propositions dessous. */
        <form onSubmit={onSubmit} className="flex flex-col gap-2">
          <div className="flex items-end gap-3 border-b border-fg/10 pb-2 transition-colors focus-within:border-accent/50">
            {textarea(
              "field-sizing-content max-h-48 min-h-12 flex-1 resize-none bg-transparent py-2 font-display text-xl leading-snug text-fg caret-accent outline-none placeholder:text-muted/70 disabled:opacity-50",
            )}
            {sendButton}
          </div>
          {/* En tapant : ce qu'on trouve tout de suite dans tes données (sans IA). */}
          {results ? (
            <section
              aria-label={t("searchResults")}
              aria-live="polite"
              className="flex flex-col pt-2"
            >
              {results.length === 0 ? (
                <p className="py-2 text-sm text-muted">{t("searchNone")}</p>
              ) : (
                <>
                  <ul className="-mx-3 flex flex-col">
                    {results.map((hit) => (
                      <li key={hit.id}>
                        <HitRow hit={hit} kindLabel={t(`kinds.${hit.kind}`)} />
                      </li>
                    ))}
                  </ul>
                  <p className="pt-1 text-xs text-muted">{t("searchAsk")}</p>
                </>
              )}
            </section>
          ) : null}
          {/* Les propositions, collées au champ : un tap remplit la question. */}
          {!results && suggestions.length > 0 ? (
            <ul
              aria-label={t("suggestions.title")}
              className="-mx-5 flex [scrollbar-width:none] gap-2 overflow-x-auto px-5 pt-2 pb-1 md:-mx-8 md:px-8 [&::-webkit-scrollbar]:hidden"
            >
              {suggestions.map((suggestion, index) => (
                <li
                  key={suggestion}
                  className="shrink-0 animate-rise [animation-delay:calc(var(--i)*60ms)] [animation-fill-mode:both] motion-reduce:animate-none"
                  style={{ "--i": index } as CSSProperties}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(suggestion);
                      inputRef.current?.focus();
                    }}
                    disabled={remaining === 0}
                    className="rounded-full border border-fg/10 px-4 py-2 text-sm whitespace-nowrap text-soft transition-[scale,border-color,color] duration-200 outline-none hover:border-accent/40 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-95 disabled:opacity-40"
                  >
                    {suggestion}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {footnote}
        </form>
      ) : null}

      {empty ? null : (
        <ol aria-label={t("askTitle")} className="flex flex-col gap-6">
          {messages.map((message) =>
            message.role === "user" ? (
              <UserBubble key={message.id} text={message.content} label={t("you")} />
            ) : (
              <AssistantMessage
                key={message.id}
                message={message}
                onAct={() => openActions(message.actions)}
              />
            ),
          )}
          {pending ? (
            <li className="flex animate-rise gap-3 motion-reduce:animate-none" aria-busy>
              <FluidEntity size="sm" lively listening className="size-9 shrink-0" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <p
                  role="status"
                  className="flex items-center gap-2 pt-2 text-xs font-medium text-accent"
                >
                  {/* Trois gouttes qui pulsent : le cerveau cherche. */}
                  <span aria-hidden className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="size-1.5 animate-pulse rounded-full bg-accent [animation-delay:calc(var(--i)*180ms)]"
                        style={{ "--i": i } as CSSProperties}
                      />
                    ))}
                  </span>
                  {statusLabel}
                </p>
                {pendingText ? (
                  <div className={ANSWER_BUBBLE}>
                    <AnswerText text={pendingText} />
                  </div>
                ) : null}
              </div>
            </li>
          ) : null}
        </ol>
      )}

      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-4xl bg-surface/70 px-5 py-4 text-sm text-soft inset-shadow-glass"
        >
          <span className="flex-1">{t(`errors.${error.key}`)}</span>
          {error.key !== "quota" && error.key !== "notFound" ? (
            <button
              type="button"
              onClick={() => {
                const question = error.question;
                setMessages((list) => (list.at(-1)?.role === "user" ? list.slice(0, -1) : list));
                void ask(question);
              }}
              className="rounded-full text-sm font-medium text-accent outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {t("retry")}
            </button>
          ) : null}
        </div>
      ) : null}

      <div ref={endRef} />

      {empty ? children : null}

      {/* En conversation : le champ reste en bas, au-dessus de la barre de navigation. */}
      {empty ? null : (
        <form
          onSubmit={onSubmit}
          className="sticky bottom-[calc(6.75rem+env(safe-area-inset-bottom))] z-10 flex flex-col gap-2 md:bottom-6"
        >
          <div className="flex items-end gap-2 rounded-4xl border border-fg/10 bg-surface/80 p-2 pl-5 inset-shadow-glass backdrop-blur-xl focus-within:border-accent/40">
            {textarea(
              "field-sizing-content max-h-40 min-h-11 flex-1 resize-none bg-transparent py-2.5 text-[0.9375rem] leading-relaxed text-fg caret-accent outline-none placeholder:text-muted/80 disabled:opacity-50",
            )}
            {sendButton}
          </div>
          {footnote ? <div className="px-5">{footnote}</div> : null}
        </form>
      )}
    </div>
  );
}

function UserBubble({ text, label }: { text: string; label: string }) {
  return (
    <li className="flex animate-rise justify-end motion-reduce:animate-none">
      <p className="max-w-[85%] rounded-4xl rounded-br-lg border border-accent/20 bg-accent/15 px-5 py-3 text-[0.9375rem] leading-relaxed whitespace-pre-wrap text-fg">
        <span className="sr-only">{label} : </span>
        {text}
      </p>
    </li>
  );
}

function AssistantMessage({ message, onAct }: { message: ChatMessage; onAct: () => void }) {
  const t = useTranslations("brain");
  return (
    <li className="flex animate-rise gap-3 motion-reduce:animate-none">
      <FluidEntity size="sm" className="size-9 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <span className="sr-only">{t("fluid")} :</span>
        <div className={ANSWER_BUBBLE}>
          <AnswerText text={message.content} />
        </div>

        {message.actions.length > 0 ? (
          <div className="flex flex-col gap-3 rounded-4xl border border-accent/25 bg-accent/10 p-4 inset-shadow-glass">
            <div className="flex items-center gap-2.5">
              <span aria-hidden className="size-2.5 rotate-45 rounded-drop bg-accent" />
              <span className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
                {t("actionReady")}
              </span>
            </div>
            <ul className="flex flex-col gap-1 text-sm text-fg">
              {message.actions.map((action) => (
                <li key={action.instruction}>{action.instruction}</li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-muted">{t("actionHint")}</span>
              <button
                type="button"
                onClick={onAct}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-accent px-4 text-sm font-medium text-on-accent inset-shadow-button outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.97]"
              >
                {t("actionOpen")}
                <ArrowRightIcon className="size-4" />
              </button>
            </div>
          </div>
        ) : null}

        {message.sources.length > 0 ? (
          <div className="flex flex-col gap-2">
            <span className="text-[0.6875rem] font-semibold tracking-[0.2em] text-muted uppercase">
              {t("sources")}
            </span>
            <ul className="flex flex-wrap gap-2">
              {message.sources.map((source) => (
                <li key={source.ref}>
                  <SourceChip source={source} kindLabel={t(`kinds.${source.kind}`)} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </li>
  );
}

function SourceChip({ source, kindLabel }: { source: BrainSource; kindLabel: string }) {
  const body = (
    <>
      <span className="text-accent">{kindLabel}</span>
      <span className="max-w-48 truncate text-fg">{source.title}</span>
    </>
  );
  const className =
    "inline-flex items-center gap-1.5 rounded-full border border-fg/10 bg-surface/70 px-3 py-1.5 text-xs inset-shadow-glass";
  return source.href ? (
    <Link
      href={source.href}
      className={cn(
        className,
        "transition-colors outline-none hover:border-accent/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
      )}
    >
      {body}
    </Link>
  ) : (
    <span className={className}>{body}</span>
  );
}

/** Un résultat de la recherche instantanée : type en couleur, titre, lien s'il y en a un. */
function HitRow({ hit, kindLabel }: { hit: BrainHit; kindLabel: string }) {
  const body = (
    <>
      <span className="w-20 shrink-0 truncate text-xs font-medium text-accent">{kindLabel}</span>
      <span className="min-w-0 flex-1 truncate text-sm text-fg">{hit.title}</span>
    </>
  );
  const className = "flex items-center gap-3 rounded-2xl px-3 py-2.5";
  return hit.href ? (
    <Link
      href={hit.href}
      className={cn(
        className,
        "transition-colors outline-none hover:bg-fg/4 focus-visible:outline-2 focus-visible:outline-accent",
      )}
    >
      {body}
      <ArrowRightIcon aria-hidden className="size-4 shrink-0 text-muted" />
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
