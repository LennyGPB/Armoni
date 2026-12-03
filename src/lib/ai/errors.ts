import { APICallError, LoadAPIKeyError, NoObjectGeneratedError, RetryError } from "ai";

/** Erreurs IA normalisées, communes au dump et au profil. */
export type AiErrorCode =
  "timeout" | "rate_limited" | "overloaded" | "refused" | "invalid_response" | "config" | "unknown";

export class AiError extends Error {
  constructor(
    readonly code: AiErrorCode,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = "AiError";
  }
}

export function classifyAiError(error: unknown): AiError {
  if (error instanceof AiError) return error;
  const cause = RetryError.isInstance(error) ? error.lastError : error;
  if (LoadAPIKeyError.isInstance(cause)) {
    return new AiError("config", "ANTHROPIC_API_KEY manquante.", { cause });
  }
  if (NoObjectGeneratedError.isInstance(cause)) {
    return new AiError("invalid_response", cause.message, { cause });
  }
  if (APICallError.isInstance(cause)) {
    const status = cause.statusCode ?? 0;
    if (status === 429) return new AiError("rate_limited", cause.message, { cause });
    if (status === 529 || status >= 500) return new AiError("overloaded", cause.message, { cause });
    if (status === 401 || status === 403) return new AiError("config", cause.message, { cause });
    // Crédit API épuisé (400 « credit balance is too low ») : problème côté serveur, pas utilisateur.
    if (/credit balance/i.test(cause.message)) {
      return new AiError("config", cause.message, { cause });
    }
    return new AiError("unknown", cause.message, { cause });
  }
  if (cause instanceof Error && (cause.name === "TimeoutError" || cause.name === "AbortError")) {
    return new AiError("timeout", cause.message, { cause });
  }
  const message = cause instanceof Error ? cause.message : String(cause);
  return new AiError("unknown", message, { cause });
}
