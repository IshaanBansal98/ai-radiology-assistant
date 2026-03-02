import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { doctors } from "@/lib/db/schema";
import { desc } from "drizzle-orm";

export async function GET() {
  const all = await db
    .select()
    .from(doctors)
    .orderBy(desc(doctors.createdAt));
  return Response.json(all);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, designation } = body;

  if (!name || !designation) {
    return Response.json(
      { error: "Missing required fields: name, designation" },
      { status: 400 }
    );
  }

  const result = await db
    .insert(doctors)
    .values({ name, designation, credentials: body.credentials })
    .returning();

  return Response.json(result[0], { status: 201 });
}
