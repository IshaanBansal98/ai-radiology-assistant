import { db } from "@/lib/db";
import { referenceReports } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function getRelevantReferences(
  examCategory: string,
  hasAbnormalFindings: boolean,
  limit: number = 3
) {
  // First, try to match both category and abnormal profile
  const matched = await db
    .select({
      examCategory: referenceReports.examCategory,
      observationsText: referenceReports.observationsText,
      opinionText: referenceReports.opinionText,
    })
    .from(referenceReports)
    .where(
      and(
        eq(referenceReports.examCategory, examCategory),
        eq(referenceReports.hasAbnormalFindings, hasAbnormalFindings)
      )
    )
    .limit(limit);

  // If not enough, fall back to just category match
  if (matched.length < limit) {
    const fallback = await db
      .select({
        examCategory: referenceReports.examCategory,
        observationsText: referenceReports.observationsText,
        opinionText: referenceReports.opinionText,
      })
      .from(referenceReports)
      .where(eq(referenceReports.examCategory, examCategory))
      .limit(limit - matched.length);

    matched.push(...fallback);
  }

  return matched;
}
