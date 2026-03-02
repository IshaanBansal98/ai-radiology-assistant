import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { referenceReports } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");

  if (category) {
    const results = await db
      .select()
      .from(referenceReports)
      .where(eq(referenceReports.examCategory, category))
      .limit(50);
    return Response.json(results);
  }

  // Return category summary
  const categories = await db
    .select({
      examCategory: referenceReports.examCategory,
      count: sql<number>`count(*)`,
    })
    .from(referenceReports)
    .groupBy(referenceReports.examCategory);

  return Response.json(categories);
}
