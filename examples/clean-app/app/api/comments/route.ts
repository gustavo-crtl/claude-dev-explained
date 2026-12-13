import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { commentSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const context = await requireUser();
  if (!context) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const parsed = commentSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid comment" }, { status: 400 });

  const { data, error } = await context.supabase
    .from("comments")
    .insert({ lesson_id: parsed.data.lessonId, body: parsed.data.body, user_id: context.user.id })
    .select("id, body, created_at")
    .single();
  if (error) return NextResponse.json({ error: "Could not save" }, { status: 400 });

  return NextResponse.json(data, { status: 201 });
}
