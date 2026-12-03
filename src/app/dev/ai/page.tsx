import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";

import { Card, CardTitle } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { prisma } from "@/lib/prisma";

/** Suivi des coûts et de la latence IA — n'existe pas en production. */
export default async function DevAiPage() {
  // Lecture en base à chaque requête : rien à pré-rendre (Cache Components).
  await connection();
  if (process.env.NODE_ENV === "production") notFound();

  const [t, format, byKind, recent] = await Promise.all([
    getTranslations("devAi"),
    getFormatter(),
    prisma.aiCall.groupBy({
      by: ["kind"],
      _count: { _all: true },
      _sum: { costUsd: true, inputTokens: true, outputTokens: true },
      _avg: { costUsd: true, latencyMs: true },
    }),
    prisma.dump.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        input: true,
        status: true,
        error: true,
        rawOutput: true,
        proposedActions: true,
        createdAt: true,
        aiCall: {
          select: {
            model: true,
            costUsd: true,
            latencyMs: true,
            inputTokens: true,
            outputTokens: true,
            cacheReadTokens: true,
          },
        },
      },
    }),
  ]);

  const usd = (value: number) =>
    format.number(value, { style: "currency", currency: "USD", maximumFractionDigits: 4 });
  const total = byKind.reduce((sum, row) => sum + Number(row._sum.costUsd ?? 0), 0);
  const count = byKind.reduce((sum, row) => sum + row._count._all, 0);
  const kind = (k: "DUMP" | "PROFILE") => byKind.find((row) => row.kind === k);
  const dumpStats = kind("DUMP");
  const profileStats = kind("PROFILE");
  const stats = [
    { label: t("count"), value: format.number(count) },
    { label: t("totalCost"), value: usd(total) },
    { label: t("avgCost"), value: usd(Number(dumpStats?._avg.costUsd ?? 0)) },
    { label: t("avgProfileCost"), value: usd(Number(profileStats?._avg.costUsd ?? 0)) },
    {
      label: t("avgLatency"),
      value: t("ms", { value: format.number(Math.round(dumpStats?._avg.latencyMs ?? 0)) }),
    },
    {
      label: t("tokens"),
      value: `${format.number(
        byKind.reduce((s, r) => s + (r._sum.inputTokens ?? 0), 0),
        "compact",
      )} / ${format.number(
        byKind.reduce((s, r) => s + (r._sum.outputTokens ?? 0), 0),
        "compact",
      )}`,
    },
  ];

  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-8 px-5 py-10 md:px-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-soft">{t("description")}</p>
      </header>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label} size="sm" className="flex flex-col gap-1">
            <dt className="text-xs text-muted">{stat.label}</dt>
            <dd className="font-display text-xl font-semibold tabular-nums">{stat.value}</dd>
          </Card>
        ))}
      </dl>

      <section className="flex flex-col gap-4">
        <CardTitle>{t("recent")}</CardTitle>
        {recent.length === 0 ? <p className="text-soft">{t("empty")}</p> : null}
        <ol className="flex flex-col gap-3">
          {recent.map((dump) => (
            <li key={dump.id}>
              <Card size="sm" className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <Chip>{dump.status}</Chip>
                  <span>
                    {format.dateTime(dump.createdAt, "short")} ·{" "}
                    {format.dateTime(dump.createdAt, "time")}
                  </span>
                  {dump.aiCall?.model ? <span>{dump.aiCall.model}</span> : null}
                  {dump.aiCall?.costUsd != null ? (
                    <span>{usd(Number(dump.aiCall.costUsd))}</span>
                  ) : null}
                  {dump.aiCall?.latencyMs != null ? (
                    <span>{t("ms", { value: format.number(dump.aiCall.latencyMs) })}</span>
                  ) : null}
                  {dump.aiCall?.inputTokens != null ? (
                    <span className="tabular-nums">
                      {dump.aiCall.inputTokens} / {dump.aiCall.outputTokens} ·{" "}
                      {t("cached", { count: dump.aiCall.cacheReadTokens ?? 0 })}
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-col gap-1">
                  <p className="text-xs text-muted">{t("input")}</p>
                  <p className="break-words whitespace-pre-line">{dump.input}</p>
                </div>
                {dump.error ? <p className="text-sm text-danger">{dump.error}</p> : null}
                <details className="group">
                  <summary className="cursor-pointer text-sm text-soft">{t("output")}</summary>
                  <pre className="mt-2 max-h-80 overflow-auto rounded-bubble-sm bg-bg p-3 text-xs">
                    {JSON.stringify(dump.rawOutput, null, 2)}
                  </pre>
                </details>
                <details>
                  <summary className="cursor-pointer text-sm text-soft">{t("actions")}</summary>
                  <pre className="mt-2 max-h-80 overflow-auto rounded-bubble-sm bg-bg p-3 text-xs">
                    {JSON.stringify(dump.proposedActions, null, 2)}
                  </pre>
                </details>
              </Card>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
