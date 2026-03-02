import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { reports } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { sql } from "drizzle-orm";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const report = await db
    .select()
    .from(reports)
    .where(eq(reports.id, parseInt(id)))
    .limit(1);

  if (report.length === 0) {
    return Response.json({ error: "Report not found" }, { status: 404 });
  }

  return Response.json(report[0]);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const result = await db
    .update(reports)
    .set({
      ...body,
      updatedAt: sql`(datetime('now'))`,
    })
    .where(eq(reports.id, parseInt(id)))
    .returning();

  if (result.length === 0) {
    return Response.json({ error: "Report not found" }, { status: 404 });
  }

  return Response.json(result[0]);
}
