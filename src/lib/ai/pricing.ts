import { z } from "zod";

/**
 * Prix Anthropic en dollars par million de tokens (tarifs API publics, vérifiés le 2026-11-25).
 * Les écritures en cache (TTL 5 min) coûtent 1,25 × l'entrée, les lectures environ 0,1 ×.
 * Surcharge possible sans redéployer le code : variable d'env `AI_PRICING` (JSON, même forme).
 */
export type ModelPrice = {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
};

const DEFAULT_PRICES: Record<string, ModelPrice> = {
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  "claude-sonnet-5": { input: 2, output: 10, cacheRead: 0.2, cacheWrite: 2.5 },
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
  "claude-haiku-4-5": { input: 1, output: 5, cacheRead: 0.1, cacheWrite: 1.25 },
};

const priceSchema = z.object({
  input: z.number().nonnegative(),
  output: z.number().nonnegative(),
  cacheRead: z.number().nonnegative(),
  cacheWrite: z.number().nonnegative(),
});

function loadPrices(): Record<string, ModelPrice> {
  const raw = process.env.AI_PRICING;
  if (!raw) return DEFAULT_PRICES;
  try {
    const parsed = z.record(z.string(), priceSchema).parse(JSON.parse(raw));
    return { ...DEFAULT_PRICES, ...parsed };
  } catch {
    console.warn("[ai] AI_PRICING invalide, tarifs par défaut utilisés.");
    return DEFAULT_PRICES;
  }
}

const PRICES = loadPrices();

export type TokenUsage = {
  /** Tokens d'entrée hors cache. */
  inputNoCache: number;
  cacheRead: number;
  cacheWrite: number;
  /** Tokens de sortie, raisonnement compris (facturé comme de la sortie). */
  output: number;
};

/** Coût en dollars, ou `null` si le modèle n'est pas dans la table (on ne devine pas). */
export function computeCostUsd(model: string, usage: TokenUsage): number | null {
  const price = PRICES[model] ?? PRICES[model.replace(/-\d{8}$/, "")];
  if (!price) return null;
  const cost =
    usage.inputNoCache * price.input +
    usage.cacheRead * price.cacheRead +
    usage.cacheWrite * price.cacheWrite +
    usage.output * price.output;
  return Math.round((cost / 1_000_000) * 1e6) / 1e6;
}
