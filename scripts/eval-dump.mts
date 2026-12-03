/**
 * Évalue le dump contre le vrai modèle : `npm run eval:dump`
 * Options : `-- --only=fr-01,en-03` pour un sous-ensemble, `-- --concurrency=4`.
 * Coûte de vrais tokens (environ 0,005 $ par cas une fois le cache chaud).
 */
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

const { DUMP_CASES, EVAL_NOW, EVAL_PROFILE, EVAL_TIME_ZONE } =
  await import("@/lib/ai/dump/__fixtures__/cases");
const { formatUserContext } = await import("@/lib/ai/context-format");
const { judgeCase } = await import("@/lib/ai/dump/__fixtures__/match");
const { runDump } = await import("@/lib/ai/dump/run");
const { AiError } = await import("@/lib/ai/errors");
const { AI_MODEL } = await import("@/lib/ai/client");

type Result = Awaited<ReturnType<typeof runDump>>;

const args = new Map(
  process.argv.slice(2).map((arg) => {
    const [key, value = ""] = arg.replace(/^--/, "").split("=");
    return [key, value] as const;
  }),
);
const only = args.get("only")?.split(",").filter(Boolean);
const concurrency = Math.max(1, Number(args.get("concurrency") ?? 4));
const cases = only ? DUMP_CASES.filter((c) => only.includes(c.id)) : DUMP_CASES;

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

console.log(
  bold(`Eval dump · ${cases.length} cas · modèle ${AI_MODEL} · concurrence ${concurrency}\n`),
);

// Premier cas seul : il écrit le cache de prompt, les suivants le lisent.
type Outcome = { id: string; result?: Result; error?: string };
const outcomes: Outcome[] = [];
async function runOne(index: number): Promise<Outcome> {
  const c = cases[index];
  // Même mise en forme du profil que l'application ; seuls les modules actifs varient.
  const { profileText, enabledModules } = formatUserContext({
    ...EVAL_PROFILE,
    modules: EVAL_PROFILE.modules.map((module) => ({
      ...module,
      enabled: c.modules ? c.modules.includes(module.key) : module.enabled,
    })),
  });
  try {
    const result = await runDump({
      input: c.input,
      locale: c.locale,
      timeZone: EVAL_TIME_ZONE,
      now: EVAL_NOW,
      context: { profileText, enabledModules, defaultCurrency: "EUR" },
    });
    return { id: c.id, result };
  } catch (error) {
    const message = error instanceof AiError ? `${error.code}: ${error.message}` : String(error);
    return { id: c.id, error: message };
  }
}

if (cases.length > 0) outcomes[0] = await runOne(0);
let cursor = 1;
await Promise.all(
  Array.from({ length: Math.min(concurrency, Math.max(0, cases.length - 1)) }, async () => {
    while (cursor < cases.length) {
      const index = cursor++;
      outcomes[index] = await runOne(index);
    }
  }),
);

let passed = 0;
let totalCost = 0;
let costed = 0;
let totalLatency = 0;
const failures: string[] = [];

for (const [index, c] of cases.entries()) {
  const outcome = outcomes[index];
  if (!outcome.result) {
    console.log(`${red("✗")} ${c.id} ${dim(c.input)}\n    ${red(`erreur : ${outcome.error}`)}`);
    failures.push(c.id);
    continue;
  }
  const { result } = outcome;
  if (result.usage.costUsd !== null) {
    totalCost += result.usage.costUsd;
    costed += 1;
  }
  totalLatency += result.usage.latencyMs;
  const verdict = judgeCase(result.actions, c.expected);
  if (verdict.pass) {
    passed += 1;
    console.log(
      `${green("✓")} ${c.id} ${dim(`${result.actions.length} action(s) · ${result.usage.latencyMs} ms`)}`,
    );
    continue;
  }
  failures.push(c.id);
  console.log(`${red("✗")} ${c.id} ${dim(`(${c.note ?? ""})`)}\n    ${dim(c.input)}`);
  for (const miss of verdict.missing) {
    console.log(
      `    ${red("attendu")}  ${miss.expected.tool} ${JSON.stringify(miss.expected.args ?? {})}`,
    );
    if (miss.closest) {
      console.log(
        `    ${red("obtenu ")}  ${miss.closest.tool} ${JSON.stringify(miss.closest.args)}`,
      );
      console.log(`    ${dim(`champs en écart : ${miss.fields.join(", ")}`)}`);
    } else {
      console.log(`    ${red("obtenu ")}  (aucune action ${miss.expected.tool})`);
    }
  }
  for (const extra of verdict.extra) {
    console.log(`    ${red("en trop")}  ${extra.tool} ${JSON.stringify(extra.args)}`);
  }
  if (result.dropped > 0)
    console.log(`    ${dim(`${result.dropped} appel(s) écarté(s) à la validation`)}`);
}

const ran = cases.length;
const rate = ran ? (passed / ran) * 100 : 0;
console.log(`\n${bold("Résultat")}  ${passed}/${ran} réussis (${rate.toFixed(1)} %)`);
console.log(
  `${bold("Coût")}      total ${totalCost.toFixed(4)} $ · moyen ${(costed ? totalCost / costed : 0).toFixed(5)} $ / dump`,
);
console.log(`${bold("Latence")}   moyenne ${Math.round(ran ? totalLatency / ran : 0)} ms`);
if (failures.length) console.log(`${bold("Ratés")}     ${failures.join(", ")}`);
