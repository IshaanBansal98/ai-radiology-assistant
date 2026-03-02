import { createProvider } from "./provider-factory";
import { buildSystemPrompt, buildUserPrompt } from "./prompts/system-prompt";
import { getRelevantReferences } from "./reference-retriever";
import { db } from "@/lib/db";
import { aiGenerationLog } from "@/lib/db/schema";
import type { AIProviderName, AIGenerationOptions } from "./types";
import fs from "fs";
import path from "path";

export interface GenerateReportInput {
  patient: {
    name: string;
    age: number;
    sex: string;
    referredBy: string;
  };
  doctor: {
    name: string;
    designation: string;
  };
  examType: string;
  examCategory: string;
  clinicalFindings: string;
  additionalNotes?: string;
  provider: AIProviderName;
  apiKey?: string;
  model?: string;
  temperature?: number;
  reportId?: number;
}

function loadStyleGuide(examCategory: string): string | undefined {
  const guidePath = path.join(
    process.cwd(),
    "data",
    "style-guides",
    `${examCategory}.json`
  );
  if (fs.existsSync(guidePath)) {
    const guide = JSON.parse(fs.readFileSync(guidePath, "utf-8"));
    return JSON.stringify(guide, null, 2);
  }
  return undefined;
}

function detectAbnormalFindings(findings: string): boolean {
  const abnormalKeywords = [
    "calculus",
    "mass",
    "enlarged",
    "cyst",
    "collection",
    "hydronephrosis",
    "effusion",
    "ascites",
    "tumor",
    "abscess",
    "stenosis",
    "dilatation",
    "thickened",
    "irregular",
    "abnormal",
    "lesion",
    "stone",
    "obstruction",
  ];
  const lower = findings.toLowerCase();
  return abnormalKeywords.some((kw) => lower.includes(kw));
}

export async function generateReport(input: GenerateReportInput) {
  const provider = createProvider(input.provider, input.apiKey);
  const hasAbnormal = detectAbnormalFindings(input.clinicalFindings);

  // Get relevant reference reports
  const references = await getRelevantReferences(
    input.examCategory,
    hasAbnormal,
    3
  );

  // Load style guide for this exam category
  const styleGuide = loadStyleGuide(input.examCategory);

  // Build prompts
  const systemPrompt = buildSystemPrompt({
    styleGuide,
    referenceReports: references,
  });

  const userPrompt = buildUserPrompt({
    patient: input.patient,
    doctor: input.doctor,
    examType: input.examType,
    clinicalFindings: input.clinicalFindings,
    additionalNotes: input.additionalNotes,
  });

  const messages = [
    { role: "system" as const, content: systemPrompt },
    { role: "user" as const, content: userPrompt },
  ];

  const defaultModel =
    input.provider === "claude" ? "claude-sonnet-4-20250514" : "gpt-4o";

  const options: AIGenerationOptions = {
    model: input.model || defaultModel,
    temperature: input.temperature ?? 0.3,
    maxTokens: 4000,
  };

  const startTime = Date.now();
  const result = await provider.generate(messages, options);
  const latency = Date.now() - startTime;

  // Log generation
  await db.insert(aiGenerationLog).values({
    reportId: input.reportId,
    provider: input.provider,
    model: result.model,
    promptTokens: result.usage.promptTokens,
    completionTokens: result.usage.completionTokens,
    latencyMs: latency,
    status: "success",
  });

  return result;
}

export async function generateReportStream(input: GenerateReportInput) {
  const provider = createProvider(input.provider);
  const hasAbnormal = detectAbnormalFindings(input.clinicalFindings);

  const references = await getRelevantReferences(
    input.examCategory,
    hasAbnormal,
    3
  );

  const styleGuide = loadStyleGuide(input.examCategory);

  const systemPrompt = buildSystemPrompt({
    styleGuide,
    referenceReports: references,
  });

  const userPrompt = buildUserPrompt({
    patient: input.patient,
    doctor: input.doctor,
    examType: input.examType,
    clinicalFindings: input.clinicalFindings,
    additionalNotes: input.additionalNotes,
  });

  const messages = [
    { role: "system" as const, content: systemPrompt },
    { role: "user" as const, content: userPrompt },
  ];

  const defaultModel =
    input.provider === "claude" ? "claude-sonnet-4-20250514" : "gpt-4o";

  const options: AIGenerationOptions = {
    model: input.model || defaultModel,
    temperature: input.temperature ?? 0.3,
    maxTokens: 4000,
  };

  return provider.generateStream(messages, options);
}
