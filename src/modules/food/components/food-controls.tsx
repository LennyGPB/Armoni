"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";

import { AddActionButton } from "@/components/ui/add-action-button";
import { BareInput } from "@/components/ui/bare-input";
import { BareTextarea } from "@/components/ui/bare-textarea";
import { Button } from "@/components/ui/button";
import { ChipGroup } from "@/components/ui/chip-group";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { ArrowRightIcon, CheckIcon, LeafIcon, ListIcon, SparkIcon } from "@/components/ui/icons";
import { BLOCK_TONES, LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
import { cn } from "@/lib/utils";
import { weekdayShort } from "@/modules/routines/format";

import {
  addShoppingItemAction,
  clearBought,
  generatePlanAction,
  moveMealAction,
  setMealStatus,
  swapMeal,
  toggleFavorite,
  toggleShoppingItem,
  tonightIdeasAction,
  updateFoodSettings,
  applyFavorite,
} from "../actions";
import type { ShoppingView } from "../service";
import { AISLES, type Recipe } from "../types";

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  function run(action: () => Promise<{ ok: boolean }>, onDone?: () => void) {
    setFailed(false);
    start(async () => {
      const result = await action();
      if (!result.ok) setFailed(true);
      else onDone?.();
      router.refresh();
    });
  }
  return { pending, failed, run };
}

/** Actions de « ce soir » : recette, autre idée (avec une envie facultative), dehors. */
export function TonightActions({ mealId }: { mealId: string }) {
  const t = useTranslations("food.tonight");
  const uid = useId();
  const [wishing, setWishing] = useState(false);
  const [wish, setWish] = useState("");
  const { pending, failed, run } = useRun();

  if (pending)
    return (
      <div role="status" className="flex items-center gap-3 text-sm text-soft">
        <FluidEntity size="sm" lively className="size-9 shrink-0" />
        {t("working")}
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      <Link
        href={`/food/recipe/${mealId}`}
        className="group flex h-14 items-center justify-between gap-3 rounded-full bg-accent pr-5 pl-6 font-display text-lg font-semibold text-on-accent inset-shadow-button transition-[scale] active:scale-[0.98]"
      >
        {t("recipe")}
        <ArrowRightIcon className="size-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
      </Link>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => (wishing ? run(() => swapMeal(mealId, wish || null)) : setWishing(true))}
        >
          <SparkIcon />
          {t("other")}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => run(() => setMealStatus(mealId, "OUT"))}>
          {t("out")}
        </Button>
      </div>
      {wishing ? (
        <div className="flex animate-rise flex-col gap-3 motion-reduce:animate-none">
          <BareTextarea
            id={`${uid}-wish`}
            label={t("wish")}
            placeholder={t("wishPlaceholder")}
            rows={2}
            maxLength={200}
            value={wish}
            onChange={(e) => setWish(e.target.value)}
          />
          <Button
            size="sm"
            className="self-end"
            onClick={() => run(() => swapMeal(mealId, wish || null))}
          >
            {t("other")}
          </Button>
        </div>
      ) : null}
      {failed ? (
        <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
          {t("failed")}
        </p>
      ) : null}
    </div>
  );
}

/** Rien de prévu ce soir : 3 idées avec ce qu'il y a déjà à la maison. */
export function TonightIdeas() {
  const t = useTranslations("food.tonight");
  const [ideas, setIdeas] = useState<Recipe[] | null>(null);
  const [pending, start] = useTransition();
  if (pending)
    return (
      <div role="status" className="flex items-center gap-3 text-sm text-soft">
        <FluidEntity size="sm" lively className="size-9 shrink-0" />
        {t("ideasLoading")}
      </div>
    );
  if (ideas === null)
    return (
      <Button
        variant="secondary"
        className="self-start"
        onClick={() => start(async () => setIdeas(await tonightIdeasAction()))}
      >
        <SparkIcon />
        {t("ideas")}
      </Button>
    );
  if (ideas.length === 0) return <p className="text-sm text-muted">{t("ideasFailed")}</p>;
  return (
    <ul className="flex flex-col divide-y divide-border border-t border-fg/8">
      {ideas.map((idea) => (
        <li key={idea.title} className="animate-rise py-3 motion-reduce:animate-none">
          <p className="font-medium">{idea.title}</p>
          <p className="text-xs text-muted">
            {idea.minutes} min ·{" "}
            {idea.ingredients
              .slice(0, 4)
              .map((i) => i.name)
              .join(", ")}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** Pas encore de planning : on le génère (l'entité ondule pendant l'attente). */
export function FoodPlanStarter() {
  const t = useTranslations("food.empty");
  const { pending, failed, run } = useRun();
  return (
    <section
      className={cn(
        "flex flex-col items-center gap-6 rounded-4xl border px-6 py-10 text-center",
        BLOCK_TONES.food.border,
      )}
    >
      <FluidEntity size="lg" listening lively={pending} />
      <div className="flex flex-col gap-2">
        <h2 className="font-display text-2xl font-semibold tracking-tight">
          {pending ? t("generating") : t("title")}
        </h2>
        {!pending ? <p className="text-soft">{t("body")}</p> : null}
      </div>
      {failed ? (
        <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
          {t("failed")}
        </p>
      ) : null}
      {!pending ? (
        <AddActionButton label={t("cta")} onClick={() => run(() => generatePlanAction(null))} />
      ) : null}
    </section>
  );
}

/** Modifier la semaine en langage naturel, ou refaire le planning. */
export function WeekChange() {
  const t = useTranslations("food.change");
  const uid = useId();
  const [text, setText] = useState("");
  const { pending, failed, run } = useRun();
  if (pending)
    return (
      <div
        role="status"
        className={cn("flex items-center gap-5 rounded-4xl border p-6", BLOCK_TONES.food.border)}
      >
        <FluidEntity size="md" listening lively className="shrink-0" />
        <p className="font-display text-lg font-semibold tracking-tight text-soft">
          {t("working")}
        </p>
      </div>
    );
  return (
    <ToneBlock tone="food" icon={SparkIcon} title={t("title")} titleId={`${uid}-title`}>
      <div className="flex flex-col gap-4 pt-1 pb-4">
        <p className="text-sm text-muted">{t("hint")}</p>
        <BareTextarea
          id={`${uid}-change`}
          label={t("title")}
          placeholder={t("placeholder")}
          rows={2}
          maxLength={300}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {failed ? (
          <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
            {t("failed")}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-between gap-2">
          <Button variant="ghost" onClick={() => run(() => generatePlanAction(null))}>
            <SparkIcon />
            {t("regenerate")}
          </Button>
          <Button
            onClick={() =>
              run(
                () => generatePlanAction(text.trim()),
                () => setText(""),
              )
            }
            disabled={!text.trim()}
          >
            {t("apply")}
          </Button>
        </div>
      </div>
    </ToneBlock>
  );
}

/** Préférences : personnes, repas à planifier, goûts, budget courses. */
export function FoodPreferences(props: {
  people: number;
  slots: "DINNER" | "LUNCH" | "BOTH";
  likes: string | null;
  dislikes: string | null;
  groceryBudget: number | null;
}) {
  const t = useTranslations("food.prefs");
  const uid = useId();
  const [form, setForm] = useState({
    people: String(props.people),
    slots: props.slots,
    likes: props.likes ?? "",
    dislikes: props.dislikes ?? "",
    budget: props.groceryBudget ? String(props.groceryBudget) : "",
  });
  const [saved, setSaved] = useState(false);
  const { pending, run } = useRun();
  const set = (patch: Partial<typeof form>) => {
    setForm((f) => ({ ...f, ...patch }));
    setSaved(false);
  };
  return (
    <ToneBlock tone="food" icon={LeafIcon} title={t("title")} titleId={`${uid}-title`}>
      <div className="flex flex-col gap-6 pt-1 pb-4">
        <p className="text-sm text-muted">{t("hint")}</p>
        <ChipGroup
          legend={t("people")}
          compact
          options={[1, 2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: String(n) }))}
          value={[form.people]}
          onChange={(next) => next[0] && set({ people: next[0] })}
        />
        <ChipGroup
          legend={t("slots")}
          compact
          options={(["DINNER", "LUNCH", "BOTH"] as const).map((value) => ({
            value,
            label: t(`slotOptions.${value}`),
          }))}
          value={[form.slots]}
          onChange={(next) => {
            if (next[0] === "DINNER" || next[0] === "LUNCH" || next[0] === "BOTH")
              set({ slots: next[0] });
          }}
        />
        <BareInput
          id={`${uid}-likes`}
          label={t("likes")}
          placeholder={t("likesPlaceholder")}
          value={form.likes}
          maxLength={300}
          onChange={(e) => set({ likes: e.target.value })}
        />
        <BareInput
          id={`${uid}-dislikes`}
          label={t("dislikes")}
          placeholder={t("dislikesPlaceholder")}
          value={form.dislikes}
          maxLength={300}
          onChange={(e) => set({ dislikes: e.target.value })}
        />
        <BareInput
          id={`${uid}-budget`}
          label={t("budget")}
          placeholder={t("budget")}
          inputMode="decimal"
          value={form.budget}
          onChange={(e) =>
            set({ budget: e.target.value.replace(/[^\d.,]/g, "").replace(",", ".") })
          }
        />
        <div className="flex items-center gap-3">
          <Button
            loading={pending}
            onClick={() =>
              run(
                () =>
                  updateFoodSettings({
                    people: Number(form.people),
                    slots: form.slots,
                    likes: form.likes.trim() || null,
                    dislikes: form.dislikes.trim() || null,
                    groceryBudget: Number(form.budget) > 0 ? Number(form.budget) : null,
                  }),
                () => setSaved(true),
              )
            }
          >
            {t("save")}
          </Button>
          {saved ? (
            <span role="status" className="flex items-center gap-1.5 text-sm text-accent">
              <CheckIcon className="size-4" />
              {t("saved")}
            </span>
          ) : null}
        </div>
      </div>
    </ToneBlock>
  );
}

/** Fiche recette : favori, déplacement vers un autre jour. */
export function RecipeActions({
  mealId,
  day,
  recipe,
  favorite,
}: {
  mealId: string;
  day: number;
  recipe: Recipe;
  favorite: boolean;
}) {
  const t = useTranslations("food.recipe");
  const locale = useLocale();
  const { pending, run } = useRun();
  return (
    <div className="flex flex-col gap-5">
      <Button
        variant="secondary"
        className="self-start"
        loading={pending}
        onClick={() => run(() => toggleFavorite(recipe))}
      >
        {favorite ? t("unfavorite") : t("favorite")}
      </Button>
      <ChipGroup
        legend={t("moveLegend")}
        compact
        options={[1, 2, 3, 4, 5, 6, 7].map((d) => ({
          value: String(d),
          label: weekdayShort(d, locale),
        }))}
        value={[String(day)]}
        onChange={(next) => {
          if (next[0] && Number(next[0]) !== day)
            run(() => moveMealAction(mealId, Number(next[0])));
        }}
      />
    </div>
  );
}

export function UseFavorite({ favoriteId, mealId }: { favoriteId: string; mealId: string }) {
  const t = useTranslations("food.favorites");
  const { pending, run } = useRun();
  return (
    <Button
      size="sm"
      loading={pending}
      onClick={() => run(() => applyFavorite(favoriteId, mealId))}
    >
      {t("use")}
    </Button>
  );
}

/** Liste de courses par rayon : cocher pendant les courses, « je l'ai déjà », ajouter un article. */
export function ShoppingList({ items }: { items: ShoppingView[] }) {
  const t = useTranslations("food.shopping");
  const uid = useId();
  const router = useRouter();
  const [name, setName] = useState("");
  const [local, setLocal] = useState<Record<string, Partial<ShoppingView>>>({});
  const [, start] = useTransition();
  const view = items.map((item) => ({ ...item, ...local[item.id] }));
  const toBuy = view.filter((i) => !i.have);
  const owned = view.filter((i) => i.have);

  function toggle(item: ShoppingView, field: "checked" | "have") {
    setLocal((current) => ({
      ...current,
      [item.id]: { ...current[item.id], [field]: !item[field] },
    }));
    start(async () => {
      await toggleShoppingItem(item.id, field);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <form
        className="flex items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) return;
          const value = name.trim();
          setName("");
          start(async () => {
            await addShoppingItemAction({ name: value });
            router.refresh();
          });
        }}
      >
        <div className="flex-1">
          <BareInput
            id={`${uid}-add`}
            label={t("add")}
            placeholder={t("addPlaceholder")}
            value={name}
            maxLength={120}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <Button type="submit" size="sm" disabled={!name.trim()}>
          {t("add")}
        </Button>
      </form>

      {toBuy.length === 0 ? <p className="text-sm text-muted">{t("empty")}</p> : null}
      {/* Un rayon = un bloc ; les rayons sont reliés par un col liquide. */}
      <div className="flex flex-col">
        <LinkedBlocks>
          {AISLES.map((aisle) => {
            const lines = toBuy.filter((i) => i.aisle === aisle);
            if (lines.length === 0) return null;
            return (
              <ToneBlock
                key={aisle}
                tone="food"
                icon={ListIcon}
                title={t(`aisles.${aisle}`)}
                titleId={`${uid}-${aisle}`}
                aside={
                  <span className="text-xs font-semibold text-module-food tabular-nums">
                    {lines.length}
                  </span>
                }
              >
                <ul className="mt-1 flex flex-col divide-y divide-border">
                  {lines.map((item) => (
                    <li key={item.id} className="flex items-center gap-3 py-2">
                      <button
                        type="button"
                        aria-pressed={item.checked}
                        aria-label={t("check", { name: item.name })}
                        onClick={() => toggle(item, "checked")}
                        className="group flex min-w-0 flex-1 items-center gap-3 text-left outline-none focus-visible:rounded-xl focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <span
                          aria-hidden
                          className={cn(
                            "grid size-8 shrink-0 place-items-center rounded-full border transition-colors motion-reduce:transition-none",
                            item.checked
                              ? "border-transparent bg-module-food text-on-accent"
                              : "border-border bg-fg/4 group-hover:border-module-food/40",
                          )}
                        >
                          {item.checked ? (
                            <CheckIcon className="size-4 animate-pop motion-reduce:animate-none" />
                          ) : null}
                        </span>
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate",
                            item.checked && "text-muted line-through",
                          )}
                        >
                          {item.name}
                          {item.quantity ? (
                            <span className="ml-2 text-xs text-muted tabular-nums">
                              {item.quantity} {item.unit ?? ""}
                            </span>
                          ) : item.unit ? (
                            <span className="ml-2 text-xs text-muted">{item.unit}</span>
                          ) : null}
                        </span>
                      </button>
                      <Button variant="ghost" size="sm" onClick={() => toggle(item, "have")}>
                        {t("have")}
                      </Button>
                    </li>
                  ))}
                </ul>
              </ToneBlock>
            );
          })}
        </LinkedBlocks>
      </div>

      {view.some((i) => i.checked && !i.have) ? (
        <Button
          variant="secondary"
          className="self-start"
          onClick={() =>
            start(async () => {
              await clearBought();
              router.refresh();
            })
          }
        >
          {t("clear")}
        </Button>
      ) : null}

      {owned.length > 0 ? (
        <ToneBlock tone="food" icon={CheckIcon} title={t("owned")} titleId={`${uid}-owned`}>
          <ul className="flex flex-wrap gap-2 pt-2 pb-3">
            {owned.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  aria-label={`${t("haveUndo")} : ${item.name}`}
                  onClick={() => toggle(item, "have")}
                  className="rounded-full bg-fg/6 px-3 py-1.5 text-sm text-soft outline-none hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {item.name}
                </button>
              </li>
            ))}
          </ul>
        </ToneBlock>
      ) : null}
    </div>
  );
}
