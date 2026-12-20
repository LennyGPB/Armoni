import type { Prisma } from "@/generated/prisma/client";
import type { ItemType, ModuleKey } from "@/generated/prisma/enums";

import { toInstant } from "./dates";
import {
  TOOL_META,
  type ItemAction,
  type ItemTypeKey,
  type ModuleKey as ActionModuleKey,
} from "./schemas";

/** Les miroirs côté client restent dans les enums Prisma (la base en a d'autres, pour l'app mobile). */
type Within<A, B> = [A] extends [B] ? true : never;
const enumsInSync: Within<ItemTypeKey, ItemType> & Within<ActionModuleKey, ModuleKey> = true;
void enumsInSync;

type ItemDraft = Omit<Prisma.ItemCreateManyInput, "userId" | "sourceDumpId">;

function clip(value: string, max = 120): string {
  return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;
}

const ITEM_TYPES: Record<ItemAction["tool"], ItemTypeKey> = {
  createTask: "TASK",
  createNote: "NOTE",
  logMeal: "MEAL",
};

/** Action validée → ligne `Item`. Les champs propres au type vont dans `data`. */
export function actionToItem(action: ItemAction, timeZone: string): ItemDraft {
  const base = {
    type: ITEM_TYPES[action.tool],
    module: TOOL_META[action.tool].module,
    data: action.args,
  };

  switch (action.tool) {
    case "createTask":
      return {
        ...base,
        title: action.args.title,
        status: null,
        taskStatus: "TODO",
        date: action.args.date ? toInstant(action.args.date, action.args.time, timeZone) : null,
      };
    case "createNote":
      return { ...base, title: clip(action.args.content), status: null, date: null };
    case "logMeal":
      return {
        ...base,
        title: clip(action.args.description),
        status: null,
        date: toInstant(action.args.date, null, timeZone),
      };
  }
}
