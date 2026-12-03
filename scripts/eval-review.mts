/**
 * Eval de la revue hebdo contre le vrai modèle : `npm run eval:review`
 * « Ta semaine en bref » : nombres venus des faits, 2-3 phrases, ton bienveillant ;
 * intentions : mesures disponibles, objectif dans la fourchette. Option : `-- --only=fr-busy-week`.
 * Coûte de vrais tokens (environ 0,005 $ par cas).
 */
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

const { REVIEW_CASES, checkReviewCase } = await import("@/lib/review/__fixtures__/cases");
const { writeReview } = await import("@/lib/review/ai");
const { AI_MODEL } = await import("@/lib/ai/client");

const only = process.argv
  .find((arg) => arg.startsWith("--only="))
  ?.slice(7)
  .split(",")
  .filter(Boolean);
const cases = only ? REVIEW_CASES.filter((c) => only.includes(c.id)) : REVIEW_CASES;

if (!process.env.ANTHROPIC_API_KEY) {
  console.error("ANTHROPIC_API_KEY manquante (.env / .env.local).");
  process.exit(1);
}

const color = (code: number) => (text: string) =>
  process.stdout.isTTY ? `\x1b[${code}m${text}\x1b[0m` : text;
const green = color(32);
const red = color(31);
const dim = color(2);
const bold = color(1);

console.log(bold(`Eval revue hebdo · ${cases.length} cas · modèle ${AI_MODEL}\n`));
const results = await Promise.all(
  cases.map(async (c) => {
    const writing = await writeReview({
      facts: c.facts,
      options: c.options,
      tone: c.tone,
      profileText: c.profileText,
    });
    if (!writing.ok)
      return {
        id: c.id,
        ok: false,
        cost: 0,
        latency: 0,
        detail: `erreur IA : ${writing.error.message}`,
      };
    const issues = checkReviewCase(c, writing);
    const text = `${writing.summary}\n    intentions : ${writing.intentions
      .map((i) => `${i.title} (${i.metric} ${i.target})`)
      .join(" · ")}`;
    return {
      id: c.id,
      ok: issues.length === 0,
      cost: writing.usage.costUsd ?? 0,
      latency: Math.round(writing.usage.latencyMs),
      detail: issues.length === 0 ? text : `${issues.join(" · ")}\n    → ${text}`,
    };
  }),
);
for (const r of results)
  console.log(
    `${r.ok ? green("✓") : red("✗")} ${r.id} ${dim(`${r.latency} ms`)}\n    ${dim(r.detail)}`,
  );

const passed = results.filter((r) => r.ok).length;
const total = results.reduce((sum, r) => sum + r.cost, 0);
console.log(`\n${bold("Résultat")}  ${passed}/${results.length} réussis`);
console.log(
  `${bold("Coût")}      total ${total.toFixed(4)} $ · moyen ${(total / Math.max(1, results.length)).toFixed(5)} $ / revue`,
);
process.exit(passed === results.length ? 0 : 1);
