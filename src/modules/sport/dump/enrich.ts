import "server-only";

import type { ProposedAction } from "@/lib/ai/dump/schemas";

import type { ModuleContext } from "../../types";
import { matchesPlannedSession } from "../match";
import { getWeek } from "../service";

/**
 * À l'analyse d'un dump : une séance notée est rattachée à la séance prévue ce jour-là (ou au
 * rattrapage du jour) si elle y correspond (« séance pecs faite », « muscu »). Sinon : séance libre.
 */
export async function enrichSportActions(
  ctx: ModuleContext,
  actions: ProposedAction[],
): Promise<ProposedAction[]> {
  if (!actions.some((action) => action.tool === "logWorkout")) return actions;
  const result: ProposedAction[] = [];
  for (const action of actions) {
    if (action.tool !== "logWorkout") {
      result.push(action);
      continue;
    }
    const { week } = await getWeek(ctx.userId, action.args.date);
    const planned = week.today?.session ?? null;
    if (planned && matchesPlannedSession(action.args.activity, planned)) {
      result.push({
        ...action,
        args: { ...action.args, planSessionId: planned.id, activity: planned.title },
      });
    } else result.push(action);
  }
  return result;
}
