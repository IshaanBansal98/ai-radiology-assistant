import type { AIProvider, AIProviderName } from "./types";
import { ClaudeProvider } from "./providers/claude";
import { OpenAIProvider } from "./providers/openai";

export function createProvider(
  name: AIProviderName,
  apiKey?: string
): AIProvider {
  switch (name) {
    case "claude":
      return new ClaudeProvider(apiKey);
    case "openai":
      return new OpenAIProvider(apiKey);
    default: {
      const exhaustiveCheck: never = name;
      throw new Error(`Unknown AI provider: ${exhaustiveCheck}`);
    }
  }
}
