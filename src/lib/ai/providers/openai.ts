import OpenAI from "openai";
import type {
  AIProvider,
  AIProviderName,
  AIMessage,
  AIGenerationOptions,
  AIGenerationResult,
} from "../types";

const DEFAULT_MODEL = "gpt-4o";

export class OpenAIProvider implements AIProvider {
  readonly name: AIProviderName = "openai";
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI();
  }

  async generate(
    messages: AIMessage[],
    options: AIGenerationOptions,
  ): Promise<AIGenerationResult> {
    const startMs = Date.now();

    const response = await this.client.chat.completions.create({
      model: options.model || DEFAULT_MODEL,
      temperature: options.temperature,
      max_tokens: options.maxTokens,
      messages: this.mapMessages(messages),
    });

    const latencyMs = Date.now() - startMs;

    const choice = response.choices[0];
    if (!choice) {
      throw new Error("OpenAI returned no choices in the response");
    }

    const usage = response.usage;

    return {
      content: choice.message.content ?? "",
      usage: {
        promptTokens: usage?.prompt_tokens ?? 0,
        completionTokens: usage?.completion_tokens ?? 0,
        totalTokens: usage?.total_tokens ?? 0,
      },
      model: response.model,
      latencyMs,
    };
  }

  async *generateStream(
    messages: AIMessage[],
    options: AIGenerationOptions,
  ): AsyncIterable<string> {
    const stream = await this.client.chat.completions.create({
      model: options.model || DEFAULT_MODEL,
      temperature: options.temperature,
      max_tokens: options.maxTokens,
      messages: this.mapMessages(messages),
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        yield delta;
      }
    }
  }

  async isAvailable(): Promise<boolean> {
    return typeof process.env.OPENAI_API_KEY === "string" &&
      process.env.OPENAI_API_KEY.length > 0;
  }

  /**
   * Maps our generic AIMessage format to OpenAI's chat completion message format.
   * OpenAI natively supports system, user, and assistant roles, so this is
   * a direct mapping.
   */
  private mapMessages(
    messages: AIMessage[],
  ): Array<{ role: "system" | "user" | "assistant"; content: string }> {
    return messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));
  }
}
