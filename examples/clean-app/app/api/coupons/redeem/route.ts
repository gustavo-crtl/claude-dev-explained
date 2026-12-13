import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { couponLimit } from "@/lib/ratelimit";
import { couponSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const context = await requireUser();
  if (!context) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const { success } = await couponLimit.limit(context.user.id);
  if (!success) return NextResponse.json({ error: "Too many attempts" }, { status: 429 });

  const parsed = couponSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid code" }, { status: 400 });

  // redeem_coupon checks the limit and counts the use in one atomic statement.
  const { data: discountPercent, error } = await context.supabase.rpc("redeem_coupon", { p_code: parsed.data.code });
  if (error) return NextResponse.json({ error: "Coupon unavailable" }, { status: 409 });

  return NextResponse.json({ discountPercent });
}
