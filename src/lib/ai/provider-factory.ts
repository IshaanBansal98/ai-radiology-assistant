import type { AIProvider, AIProviderName } from "./types";
import { ClaudeProvider } from "./providers/claude";
import { OpenAIProvider } from "./providers/openai";

/**
 * Creates an AI provider instance by name.
 *
 * @param name - The provider to instantiate ("claude" or "openai")
 * @returns A configured AIProvider ready for use
 * @throws Error if the provider name is not recognized
 */
export function createProvider(name: AIProviderName): AIProvider {
  switch (name) {
    case "claude":
      return new ClaudeProvider();
    case "openai":
      return new OpenAIProvider();
    default: {
      const exhaustiveCheck: never = name;
      throw new Error(`Unknown AI provider: ${exhaustiveCheck}`);
    }
  }
}
