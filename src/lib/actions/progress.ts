"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { PREFERENCE_COOKIE_MAX_AGE } from "@/lib/preferences";
import {
  markFeedbackSeen,
  pendingFeedback,
  setAccent,
  syncProgress,
  type XpFeedback,
} from "@/lib/progress/service";
import { ACCENT_COOKIE, accentUnlocked, isAccentKey } from "@/lib/progress/themes";

async function userId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

/** Gains pas encore montrés (après une navigation, ou une action faite ailleurs). */
export async function pullXpFeedbackAction(): Promise<XpFeedback | null> {
  const id = await userId();
  if (!id) return null;
  return pendingFeedback(id);
}

const seenSchema = z.object({
  ids: z.array(z.string().min(1).max(40)).max(20),
  level: z.number().int().min(1).max(99).nullable(),
});

export async function markXpSeenAction(input: unknown): Promise<void> {
  const id = await userId();
  const parsed = seenSchema.safeParse(input);
  if (!id || !parsed.success) return;
  await markFeedbackSeen(id, parsed.data.ids, parsed.data.level);
}

/** Thème d'accent : seulement s'il est débloqué. Le cookie évite tout flash au rechargement. */
export async function setAccentAction(accent: unknown): Promise<{ ok: boolean }> {
  const id = await userId();
  if (!id || !isAccentKey(accent)) return { ok: false };
  const { level } = await syncProgress(id);
  if (!accentUnlocked(accent, level)) return { ok: false };
  await setAccent(id, accent);
  (await cookies()).set(ACCENT_COOKIE, accent, {
    path: "/",
    maxAge: PREFERENCE_COOKIE_MAX_AGE,
    sameSite: "lax",
  });
  revalidatePath("/progress");
  revalidatePath("/profile");
  return { ok: true };
}
