import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  // Check for keys from headers (user-provided) or env vars (server-configured)
  const claudeKey =
    request.headers.get("x-anthropic-key") || process.env.ANTHROPIC_API_KEY;
  const openaiKey =
    request.headers.get("x-openai-key") || process.env.OPENAI_API_KEY;

  return Response.json({
    providers: [
      { name: "claude", available: !!claudeKey },
      { name: "openai", available: !!openaiKey },
    ],
  });
}
