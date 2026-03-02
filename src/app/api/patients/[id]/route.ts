import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { patients } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const patient = await db
    .select()
    .from(patients)
    .where(eq(patients.id, parseInt(id)))
    .limit(1);

  if (patient.length === 0) {
    return Response.json({ error: "Patient not found" }, { status: 404 });
  }

  return Response.json(patient[0]);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const result = await db
    .update(patients)
    .set(body)
    .where(eq(patients.id, parseInt(id)))
    .returning();

  if (result.length === 0) {
    return Response.json({ error: "Patient not found" }, { status: 404 });
  }

  return Response.json(result[0]);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await db.delete(patients).where(eq(patients.id, parseInt(id)));
  return Response.json({ success: true });
}
