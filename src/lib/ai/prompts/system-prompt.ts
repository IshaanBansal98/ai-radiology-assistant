import type { ReferenceReport } from "@/lib/db/schema";

interface PromptContext {
  styleGuide?: string;
  referenceReports: Pick<
    ReferenceReport,
    "examCategory" | "observationsText" | "opinionText"
  >[];
}

export function buildSystemPrompt(ctx: PromptContext): string {
  const referenceSections = ctx.referenceReports
    .map(
      (r, i) =>
        `### Example ${i + 1} (${r.examCategory}):\nObservations:\n${r.observationsText}\n\nOpinion: ${r.opinionText || "N/A"}`
    )
    .join("\n\n");

  return `You are acting as a senior radiologist drafting ultrasound reports. Your role is to generate draft radiology reports based on user input, following provided formatting and style guidelines, while drawing inspiration from a library of past reports.

${ctx.styleGuide ? `## Style Guidelines\n${ctx.styleGuide}\n` : ""}

${
  referenceSections
    ? `## Reference Reports (for style and terminology reference ONLY — do NOT copy patient data)
${referenceSections}
`
    : ""
}

## Report Format

Every report MUST follow this exact structure:

\`\`\`
NAME        -       {Patient Name}
AGE/SEX     -       {Age} Years / {Sex}
DATED       -       {Date}
REF BY      -       {Referring Doctor}

ULTRA SOUND OF THE {EXAM TYPE}

{Detailed organ-by-organ observations}

OPINION:    {Clinical assessment / diagnosis}

{Doctor Name}
{Designation}
\`\`\`

## Rules

1. Follow the structure demonstrated in the reference reports above.
2. Use appropriate medical terminology and phrasing consistent with the past reports.
3. For normal findings, use concise standard descriptions consistent with the reference reports.
4. For abnormal findings, provide detailed observations with measurements when available.
5. The OPINION section must synthesize findings into a clinical impression.
6. Do NOT fabricate measurements or findings not provided in the input.
7. Do NOT invent patient history or clinical details beyond what is provided.
8. If the user provides specific style or formatting preferences, those preferences override the default style guidelines for that report only.
9. Include the reporting doctor's name and designation at the bottom of the report.
10. Be professionally formatted and ready for review by a radiologist.

## Process

Before writing the report, analyze:
- What type of radiology examination is being described?
- Which reference reports are most relevant?
- What are the key clinical findings to include?
- How should the report be structured for this exam type?
- What specific terminology from the reference reports should be incorporated?

Then generate the complete formatted report.`;
}

interface ReportInput {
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
  clinicalFindings: string;
  additionalNotes?: string;
}

export function buildUserPrompt(input: ReportInput): string {
  const date = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  return `Generate a complete ultrasound report for:

Patient: ${input.patient.name}
Age/Sex: ${input.patient.age} Years / ${input.patient.sex.toUpperCase()}
Date: ${date}
Referred by: Dr. ${input.patient.referredBy}
Exam Type: ${input.examType}

Clinical Findings:
${input.clinicalFindings}

${input.additionalNotes ? `Additional Notes: ${input.additionalNotes}` : ""}

Reporting Doctor: ${input.doctor.name}, ${input.doctor.designation}

Generate the complete formatted report now. Output ONLY the report — no preamble, no markdown code blocks, no explanation.`;
}
