import { anthropic, type AnthropicLanguageModelOptions } from "@ai-sdk/anthropic";

/**
 * Provider et modèle IA. La clé `ANTHROPIC_API_KEY` est lue par le provider, côté serveur uniquement.
 * `AI_MODEL` permet de changer de modèle sans toucher au code.
 */
export const AI_MODEL = process.env.AI_MODEL?.trim() || "claude-sonnet-5-5";

export function dumpModel() {
  return anthropic(AI_MODEL);
}

/**
 * Le découpage d'un dump est une extraction courte : pas de réflexion préalable (`between_tools`)
 * et effort bas → latence et coût minimaux. Le calcul des dates est fait côté serveur.
 * `between_tools` n'existe que sur Sonnet 5.5 : les autres modèles gardent leur réglage par défaut.
 */
export function dumpProviderOptions() {
  const anthropicOptions = AI_MODEL.startsWith("claude-sonnet-5-5")
    ? ({
        thinking: { type: "between_tools" },
        effort: "low",
      } satisfies AnthropicLanguageModelOptions)
    : ({ effort: "low" } satisfies AnthropicLanguageModelOptions);
  return { anthropic: anthropicOptions };
}
