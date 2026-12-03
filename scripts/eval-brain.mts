/**
 * Eval de « Demande à ton cerveau » contre le vrai modèle : `npm run eval:brain`
 * Jeu de données fictif ; pour chaque question : bons outils, nombres venus des outils,
 * sources, action proposée, « je ne sais pas » quand il faut, conseil général signalé.
 * Options : `-- --only=fr-unknown,fr-action`, `-- --concurrency=4`.
 * Coûte de vrais tokens (environ 0,01 $ par cas).
 */
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

const { BRAIN_CASES, checkBrainCase } = await import("@/lib/brain/__fixtures__/cases");
const { runBrain } = await import("@/lib/brain/run");
const { AI_MODEL } = await import("@/lib/ai/client");

const args = new Map(
  process.argv.slice(2).map((arg) => {
    const [key, value = ""] = arg.replace(/^--/, "").split("=");
    return [key, value] as const;
  }),
);
const only = args.get("only")?.split(",").filter(Boolean);
const concurrency = Math.max(1, Number(args.get("concurrency") ?? 4));
const cases = only ? BRAIN_CASES.filter((c) => only.includes(c.id)) : BRAIN_CASES;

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

const WEEKDAY = { fr: "jeudi", en: "Thursday" } as const;

type Outcome = { id: string; ok: boolean; cost: number; latency: number; detail: string };

async function run(c: (typeof cases)[number]): Promise<Outcome> {
  try {
    const answer = await runBrain({
      ds: c.ds,
      tone: c.tone ?? "BUDDY",
      profileText: "(eval)",
      weekday: WEEKDAY[c.ds.locale],
      history: [],
      question: c.question,
    });
    const issues = checkBrainCase(c, answer);
    const summary = `[${answer.toolCalls.join(",")}] ${answer.text.replace(/\s+/g, " ")}`;
    return {
      id: c.id,
      ok: issues.length === 0,
      cost: answer.usage.costUsd ?? 0,
      latency: Math.round(answer.usage.latencyMs),
      detail: issues.length === 0 ? summary : `${issues.join(" · ")}\n    → ${summary}`,
    };
  } catch (error) {
    return { id: c.id, ok: false, cost: 0, latency: 0, detail: `erreur : ${String(error)}` };
  }
}

console.log(bold(`Eval cerveau · ${cases.length} cas · modèle ${AI_MODEL}\n`));
const results: Outcome[] = [];
for (let i = 0; i < cases.length; i += concurrency) {
  const batch = await Promise.all(cases.slice(i, i + concurrency).map(run));
  for (const r of batch)
    console.log(
      `${r.ok ? green("✓") : red("✗")} ${r.id} ${dim(`${r.latency} ms`)}\n    ${dim(r.detail)}`,
    );
  results.push(...batch);
}

const passed = results.filter((r) => r.ok).length;
const total = results.reduce((sum, r) => sum + r.cost, 0);
const latency = results.reduce((sum, r) => sum + r.latency, 0) / Math.max(1, results.length);
console.log(`\n${bold("Résultat")}  ${passed}/${results.length} réussis`);
console.log(
  `${bold("Coût")}      total ${total.toFixed(4)} $ · moyen ${(total / Math.max(1, results.length)).toFixed(5)} $ / question`,
);
console.log(`${bold("Latence")}   moyenne ${Math.round(latency)} ms`);
process.exit(passed === results.length ? 0 : 1);
