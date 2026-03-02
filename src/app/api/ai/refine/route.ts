import { NextRequest } from "next/server";
import { createProvider } from "@/lib/ai/provider-factory";
import type { AIProviderName } from "@/lib/ai/types";

function getApiKey(request: NextRequest, provider: AIProviderName): string | undefined {
  if (provider === "claude") {
    return request.headers.get("x-anthropic-key") || process.env.ANTHROPIC_API_KEY || undefined;
  }
  return request.headers.get("x-openai-key") || process.env.OPENAI_API_KEY || undefined;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { currentReport, instruction, provider: providerName } = body;

    if (!currentReport || !instruction) {
      return Response.json(
        { error: "Missing required fields: currentReport, instruction" },
        { status: 400 }
      );
    }

    const name: AIProviderName = providerName || "claude";
    const apiKey = getApiKey(request, name);

    if (!apiKey) {
      return Response.json(
        {
          error: `No API key configured for ${name}. Please add your API key in Settings.`,
        },
        { status: 400 }
      );
    }

    const provider = createProvider(name, apiKey);

    const messages = [
      {
        role: "system" as const,
        content: `You are a senior radiologist refining an existing ultrasound report.
Make the requested changes while maintaining proper medical terminology, report structure, and professional formatting.
Output ONLY the complete refined report — no preamble, no markdown code blocks, no explanation.`,
      },
      {
        role: "user" as const,
        content: `Here is the current report:\n\n${currentReport}\n\nPlease make the following changes:\n${instruction}`,
      },
    ];

    const defaultModel =
      name === "claude" ? "claude-sonnet-4-20250514" : "gpt-4o";

    const stream = provider.generateStream(messages, {
      model: body.model || defaultModel,
      temperature: 0.3,
      maxTokens: 4000,
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            controller.enqueue(encoder.encode(chunk));
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
      },
    });
  } catch (error) {
    console.error("Report refinement error:", error);
    const message =
      error instanceof Error ? error.message : "Unknown error occurred";
    return Response.json({ error: message }, { status: 500 });
  }
}
