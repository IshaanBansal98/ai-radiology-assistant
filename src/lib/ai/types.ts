export type AIProviderName = "claude" | "openai";

export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AIGenerationOptions {
  model: string;
  temperature: number;
  maxTokens: number;
}

export interface AIGenerationResult {
  content: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;
  latencyMs: number;
}

export interface AIProvider {
  readonly name: AIProviderName;
  generate(
    messages: AIMessage[],
    options: AIGenerationOptions,
  ): Promise<AIGenerationResult>;
  generateStream(
    messages: AIMessage[],
    options: AIGenerationOptions,
  ): AsyncIterable<string>;
  isAvailable(): Promise<boolean>;
}
