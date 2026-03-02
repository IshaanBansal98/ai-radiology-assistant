import Anthropic from "@anthropic-ai/sdk";
import type {
  AIProvider,
  AIProviderName,
  AIMessage,
  AIGenerationOptions,
  AIGenerationResult,
} from "../types";

const DEFAULT_MODEL = "claude-sonnet-4-20250514";

export class ClaudeProvider implements AIProvider {
  readonly name: AIProviderName = "claude";
  private client: Anthropic;

  constructor() {
    this.client = new Anthropic();
  }

  async generate(
    messages: AIMessage[],
    options: AIGenerationOptions,
  ): Promise<AIGenerationResult> {
    const { systemMessage, userAssistantMessages } =
      this.extractMessages(messages);

    const startMs = Date.now();

    const response = await this.client.messages.create({
      model: options.model || DEFAULT_MODEL,
      max_tokens: options.maxTokens,
      temperature: options.temperature,
      ...(systemMessage ? { system: systemMessage } : {}),
      messages: userAssistantMessages,
    });

    const latencyMs = Date.now() - startMs;

    const content = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("");

    return {
      content,
      usage: {
        promptTokens: response.usage.input_tokens,
        completionTokens: response.usage.output_tokens,
        totalTokens:
          response.usage.input_tokens + response.usage.output_tokens,
      },
      model: response.model,
      latencyMs,
    };
  }

  async *generateStream(
    messages: AIMessage[],
    options: AIGenerationOptions,
  ): AsyncIterable<string> {
    const { systemMessage, userAssistantMessages } =
      this.extractMessages(messages);

    const stream = this.client.messages.stream({
      model: options.model || DEFAULT_MODEL,
      max_tokens: options.maxTokens,
      temperature: options.temperature,
      ...(systemMessage ? { system: systemMessage } : {}),
      messages: userAssistantMessages,
    });

    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        yield event.delta.text;
      }
    }
  }

  async isAvailable(): Promise<boolean> {
    return typeof process.env.ANTHROPIC_API_KEY === "string" &&
      process.env.ANTHROPIC_API_KEY.length > 0;
  }

  /**
   * Separates the system message from user/assistant messages.
   * The Anthropic API accepts the system prompt as a top-level parameter
   * rather than as part of the messages array.
   */
  private extractMessages(messages: AIMessage[]): {
    systemMessage: string | undefined;
    userAssistantMessages: Array<{ role: "user" | "assistant"; content: string }>;
  } {
    let systemMessage: string | undefined;
    const userAssistantMessages: Array<{
      role: "user" | "assistant";
      content: string;
    }> = [];

    for (const msg of messages) {
      if (msg.role === "system") {
        // Concatenate multiple system messages if present
        systemMessage = systemMessage
          ? `${systemMessage}\n\n${msg.content}`
          : msg.content;
      } else {
        userAssistantMessages.push({
          role: msg.role,
          content: msg.content,
        });
      }
    }

    return { systemMessage, userAssistantMessages };
  }
}
