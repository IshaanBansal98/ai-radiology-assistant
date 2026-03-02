import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { doctors } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const doctor = await db
    .select()
    .from(doctors)
    .where(eq(doctors.id, parseInt(id)))
    .limit(1);

  if (doctor.length === 0) {
    return Response.json({ error: "Doctor not found" }, { status: 404 });
  }

  return Response.json(doctor[0]);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const result = await db
    .update(doctors)
    .set(body)
    .where(eq(doctors.id, parseInt(id)))
    .returning();

  if (result.length === 0) {
    return Response.json({ error: "Doctor not found" }, { status: 404 });
  }

  return Response.json(result[0]);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await db.delete(doctors).where(eq(doctors.id, parseInt(id)));
  return Response.json({ success: true });
}
