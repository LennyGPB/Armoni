/**
 * Eval de fidélité du brief contre le vrai modèle : `npm run eval:brief`
 * Pour chaque jeu de faits : les nombres, horaires et titres du texte doivent venir des faits,
 * et la longueur est respectée. Options : `-- --only=fr-busy,en-empty`, `-- --concurrency=4`.
 * Coûte de vrais tokens (environ 0,005 $ par cas).
 */
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

const { BRIEF_CASES } = await import("@/lib/ai/brief/__fixtures__/cases");
const { writeBrief } = await import("@/lib/ai/brief/generate");
const { describeIssues } = await import("@/lib/ai/brief/fidelity");
const { AI_MODEL } = await import("@/lib/ai/client");

const args = new Map(
  process.argv.slice(2).map((arg) => {
    const [key, value = ""] = arg.replace(/^--/, "").split("=");
    return [key, value] as const;
  }),
);
const only = args.get("only")?.split(",").filter(Boolean);
const concurrency = Math.max(1, Number(args.get("concurrency") ?? 4));
const cases = only ? BRIEF_CASES.filter((c) => only.includes(c.id)) : BRIEF_CASES;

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

type Outcome = { id: string; ok: boolean; cost: number; latency: number; detail: string };

async function run(c: (typeof cases)[number]): Promise<Outcome> {
  const attempt = await writeBrief({
    facts: c.facts,
    profileText: c.profileText,
    tone: c.tone,
    locale: c.locale,
  });
  if (!attempt.ok)
    return {
      id: c.id,
      ok: false,
      cost: 0,
      latency: 0,
      detail: `erreur IA : ${attempt.error.message}`,
    };
  const words = attempt.content.text.split(/\s+/).filter(Boolean).length;
  return {
    id: c.id,
    ok: attempt.issues.length === 0,
    cost: attempt.usage.costUsd ?? 0,
    latency: attempt.usage.latencyMs,
    detail:
      attempt.issues.length === 0
        ? `${words} mots · ${attempt.content.greeting} ${attempt.content.text}`
        : `${describeIssues(attempt.issues)}\n    → ${attempt.content.text}`,
  };
}

console.log(bold(`Eval brief · ${cases.length} cas · modèle ${AI_MODEL}\n`));
const results: Outcome[] = [];
for (let i = 0; i < cases.length; i += concurrency) {
  const batch = await Promise.all(cases.slice(i, i + concurrency).map(run));
  for (const r of batch) {
    console.log(
      `${r.ok ? green("✓") : red("✗")} ${r.id} ${dim(`${r.latency} ms`)}\n    ${dim(r.detail)}`,
    );
  }
  results.push(...batch);
}

const passed = results.filter((r) => r.ok).length;
const total = results.reduce((sum, r) => sum + r.cost, 0);
const latency = results.reduce((sum, r) => sum + r.latency, 0) / Math.max(1, results.length);
console.log(
  `\n${bold("Résultat")}  ${passed}/${results.length} fidèles (${((passed / Math.max(1, results.length)) * 100).toFixed(1)} %)`,
);
console.log(
  `${bold("Coût")}      total ${total.toFixed(4)} $ · moyen ${(total / Math.max(1, results.length)).toFixed(5)} $ / brief`,
);
console.log(`${bold("Latence")}   moyenne ${Math.round(latency)} ms`);
process.exit(passed === results.length ? 0 : 1);
