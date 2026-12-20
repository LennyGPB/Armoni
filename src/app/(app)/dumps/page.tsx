import { connection } from "next/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";

import { moduleTone } from "@/components/dump/module-tone";
import { Card } from "@/components/ui/card";
import { Chip, type ChipTone } from "@/components/ui/chip";
import type { DumpStatus } from "@/generated/prisma/enums";
import { proposedActionsSchema } from "@/lib/ai/dump/schemas";
import { auth } from "@/lib/auth";
import { isModuleKey } from "@/modules/keys";
import { prisma } from "@/lib/prisma";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("dumps");
  return { title: t("title") };
}

const STATUS_TONE: Record<DumpStatus, ChipTone> = {
  PENDING: "accent",
  CONFIRMED: "routine",
  CANCELLED: "neutral",
  FAILED: "sport",
};

export default async function DumpsPage() {
  // Lecture en base à chaque requête : rien à pré-rendre (Cache Components).
  await connection();
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [t, tDump, format, dumps] = await Promise.all([
    getTranslations("dumps"),
    getTranslations("dump"),
    getFormatter(),
    prisma.dump.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        input: true,
        status: true,
        createdAt: true,
        proposedActions: true,
        items: { select: { id: true, title: true, module: true }, orderBy: { createdAt: "asc" } },
      },
    }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
          {t("title")}
        </h1>
        <p className="text-soft">{t("description")}</p>
      </div>

      {dumps.length === 0 ? (
        <Card>
          <p className="text-soft">{t("empty")}</p>
        </Card>
      ) : (
        <ol className="flex flex-col gap-3">
          {dumps.map((dump) => {
            const proposed = proposedActionsSchema.safeParse(dump.proposedActions);
            const proposedCount = proposed.success ? proposed.data.length : 0;
            return (
              <li key={dump.id}>
                <Card size="sm" className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <time
                      dateTime={dump.createdAt.toISOString()}
                      className="text-xs text-muted first-letter:uppercase"
                    >
                      {format.dateTime(dump.createdAt, "long")} ·{" "}
                      {format.dateTime(dump.createdAt, "time")}
                    </time>
                    <Chip tone={STATUS_TONE[dump.status]}>{t(`status.${dump.status}`)}</Chip>
                  </div>
                  <p className="break-words whitespace-pre-line text-fg">{dump.input}</p>
                  {dump.items.length > 0 ? (
                    <div className="flex flex-col gap-2">
                      <p className="text-xs text-muted">
                        {t("items", { count: dump.items.length })}
                      </p>
                      <ul className="flex flex-wrap gap-2">
                        {dump.items.map((item) => (
                          <li key={item.id}>
                            <Chip
                              tone={moduleTone(isModuleKey(item.module) ? item.module : null)}
                              className="max-w-full"
                            >
                              <span className="truncate">
                                {isModuleKey(item.module)
                                  ? tDump(`moduleNames.${item.module}`)
                                  : tDump("general")}
                                {" · "}
                                {item.title}
                              </span>
                            </Chip>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : dump.status !== "FAILED" ? (
                    <p className="text-xs text-muted">{t("proposed", { count: proposedCount })}</p>
                  ) : null}
                </Card>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
