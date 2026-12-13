import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const context = await requireUser();
  if (!context) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const { id } = await params;
  // RLS already limits orders to their owner; the user_id filter makes it explicit.
  const { data: order } = await context.supabase
    .from("orders")
    .select("id, course_id, amount_cents, status, created_at")
    .eq("id", id)
    .eq("user_id", context.user.id)
    .single();

  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  return NextResponse.json(order);
}
