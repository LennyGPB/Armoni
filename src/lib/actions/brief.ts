"use server";

import { z } from "zod";

import { auth } from "@/lib/auth";
import { markBriefRead } from "@/lib/daily/brief.server";

/** Le brief a été affiché : `readAt` (première lecture). */
export async function markBriefReadAction(briefId: unknown): Promise<void> {
  const session = await auth();
  const userId = session?.user?.id;
  const parsed = z.string().min(1).max(64).safeParse(briefId);
  if (!userId || !parsed.success) return;
  await markBriefRead(userId, parsed.data);
}
