import { NextRequest } from "next/server";
import {
  generateReport,
  generateReportStream,
} from "@/lib/ai/report-pipeline";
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

    // Validate required fields
    const { patient, doctor, examType, examCategory, clinicalFindings } = body;
    if (!patient?.name || !patient?.age || !patient?.sex || !patient?.referredBy) {
      return Response.json(
        { error: "Missing required patient fields: name, age, sex, referredBy" },
        { status: 400 }
      );
    }
    if (!doctor?.name || !doctor?.designation) {
      return Response.json(
        { error: "Missing required doctor fields: name, designation" },
        { status: 400 }
      );
    }
    if (!examType || !examCategory || !clinicalFindings) {
      return Response.json(
        {
          error:
            "Missing required fields: examType, examCategory, clinicalFindings",
        },
        { status: 400 }
      );
    }

    const provider: AIProviderName = body.provider || "claude";
    const apiKey = getApiKey(request, provider);

    if (!apiKey) {
      return Response.json(
        {
          error: `No API key configured for ${provider}. Please add your API key in Settings.`,
        },
        { status: 400 }
      );
    }

    const stream = body.stream ?? true;

    if (stream) {
      const streamIterable = await generateReportStream({
        patient,
        doctor,
        examType,
        examCategory,
        clinicalFindings,
        additionalNotes: body.additionalNotes,
        provider,
        apiKey,
        model: body.model,
        temperature: body.temperature,
        reportId: body.reportId,
      });

      const encoder = new TextEncoder();
      const readable = new ReadableStream({
        async start(controller) {
          try {
            for await (const chunk of streamIterable) {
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
    }

    // Non-streaming response
    const result = await generateReport({
      patient,
      doctor,
      examType,
      examCategory,
      clinicalFindings,
      additionalNotes: body.additionalNotes,
      provider,
      apiKey,
      model: body.model,
      temperature: body.temperature,
      reportId: body.reportId,
    });

    return Response.json({
      report: result.content,
      usage: result.usage,
      model: result.model,
      latencyMs: result.latencyMs,
    });
  } catch (error) {
    console.error("Report generation error:", error);
    const message =
      error instanceof Error ? error.message : "Unknown error occurred";
    return Response.json({ error: message }, { status: 500 });
  }
}
