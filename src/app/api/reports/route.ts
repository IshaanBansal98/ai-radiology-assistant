import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { reports } from "@/lib/db/schema";
import { desc } from "drizzle-orm";

export async function GET() {
  const all = await db
    .select()
    .from(reports)
    .orderBy(desc(reports.createdAt));
  return Response.json(all);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { patientId, doctorId, examType, examCategory, clinicalInput } = body;

  if (!patientId || !doctorId || !examType || !examCategory || !clinicalInput) {
    return Response.json(
      {
        error:
          "Missing required fields: patientId, doctorId, examType, examCategory, clinicalInput",
      },
      { status: 400 }
    );
  }

  const result = await db
    .insert(reports)
    .values({
      patientId,
      doctorId,
      examType,
      examCategory,
      clinicalInput:
        typeof clinicalInput === "string"
          ? clinicalInput
          : JSON.stringify(clinicalInput),
      generatedReport: body.generatedReport,
      finalReport: body.finalReport,
      aiProvider: body.aiProvider,
      aiModel: body.aiModel,
      status: body.status || "draft",
    })
    .returning();

  return Response.json(result[0], { status: 201 });
}
