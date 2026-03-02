import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { patients } from "@/lib/db/schema";
import { desc } from "drizzle-orm";

export async function GET() {
  const all = await db
    .select()
    .from(patients)
    .orderBy(desc(patients.createdAt));
  return Response.json(all);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, age, sex, referredBy } = body;

  if (!name || !age || !sex || !referredBy) {
    return Response.json(
      { error: "Missing required fields: name, age, sex, referredBy" },
      { status: 400 }
    );
  }

  const result = await db
    .insert(patients)
    .values({ name, age, sex, referredBy })
    .returning();

  return Response.json(result[0], { status: 201 });
}
