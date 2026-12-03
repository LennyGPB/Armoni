"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition, type FormEvent } from "react";

import { CheckIcon, CloseIcon, PencilIcon, TrashIcon } from "@/components/ui/icons";
import { deleteConversationAction, renameConversationAction } from "@/lib/actions/brain";
import { cn } from "@/lib/utils";

const ICON_BUTTON =
  "grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors outline-none hover:bg-fg/6 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40 [&_svg]:size-4";

/**
 * Renommer / supprimer une conversation (liste ou en-tête). `afterDelete` : où aller ensuite
 * (depuis la conversation elle-même, retour à Mon cerveau).
 */
export function ConversationActions({
  id,
  title,
  afterDelete,
  className,
  titleClassName,
  children,
}: {
  id: string;
  title: string;
  afterDelete?: string;
  className?: string;
  titleClassName?: string;
  /** Le titre affiché hors édition (souvent un lien). */
  children: React.ReactNode;
}) {
  const t = useTranslations("brain");
  const router = useRouter();
  const [mode, setMode] = useState<"view" | "rename" | "delete">("view");
  const [value, setValue] = useState(title);
  const [isPending, startTransition] = useTransition();

  function rename(event: FormEvent) {
    event.preventDefault();
    const next = value.trim();
    if (!next || next === title) return setMode("view");
    startTransition(async () => {
      await renameConversationAction({ id, title: next });
      setMode("view");
      router.refresh();
    });
  }

  function remove() {
    startTransition(async () => {
      await deleteConversationAction(id);
      if (afterDelete) router.replace(afterDelete);
      else router.refresh();
    });
  }

  if (mode === "rename")
    return (
      <form onSubmit={rename} className={cn("flex items-center gap-1", className)}>
        <label htmlFor={`rename-${id}`} className="sr-only">
          {t("renameLabel")}
        </label>
        <input
          id={`rename-${id}`}
          value={value}
          maxLength={80}
          autoFocus
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setMode("view");
          }}
          className={cn(
            "min-w-0 flex-1 rounded-full border border-accent/40 bg-transparent px-4 py-1.5 text-fg caret-accent outline-none",
            titleClassName,
          )}
        />
        <button type="submit" aria-label={t("save")} disabled={isPending} className={ICON_BUTTON}>
          <CheckIcon />
        </button>
        <button
          type="button"
          aria-label={t("cancel")}
          onClick={() => setMode("view")}
          className={ICON_BUTTON}
        >
          <CloseIcon />
        </button>
      </form>
    );

  if (mode === "delete")
    return (
      <div role="alert" className={cn("flex flex-wrap items-center gap-2", className)}>
        <span className="flex-1 text-sm text-fg">{t("deleteConfirm")}</span>
        <button
          type="button"
          onClick={remove}
          disabled={isPending}
          className="h-9 rounded-full bg-fg px-4 text-sm font-medium text-bg outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50"
        >
          {t("deleteConfirmYes")}
        </button>
        <button
          type="button"
          onClick={() => setMode("view")}
          className="h-9 rounded-full px-3 text-sm text-muted outline-none hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {t("cancel")}
        </button>
      </div>
    );

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <div className="min-w-0 flex-1">{children}</div>
      <button
        type="button"
        aria-label={`${t("rename")} · ${title}`}
        onClick={() => {
          setValue(title);
          setMode("rename");
        }}
        className={ICON_BUTTON}
      >
        <PencilIcon />
      </button>
      <button
        type="button"
        aria-label={`${t("delete")} · ${title}`}
        onClick={() => setMode("delete")}
        className={ICON_BUTTON}
      >
        <TrashIcon />
      </button>
    </div>
  );
}
