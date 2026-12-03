import { auth } from "@/lib/auth";
import { pendingFeedback } from "@/lib/progress/service";

import { XpFeedback } from "./xp-feedback";

/**
 * Point d'entrée serveur des retours d'XP (dans le layout) : re-rendu après chaque action
 * qui revalide la page, il apporte les gains pas encore montrés.
 */
export async function XpFeedbackSlot() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;
  const feedback = await pendingFeedback(userId).catch(() => null);
  return <XpFeedback initial={feedback} />;
}
