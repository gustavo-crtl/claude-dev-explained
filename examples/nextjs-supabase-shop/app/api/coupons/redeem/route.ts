import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Applies a coupon to the signed-in customer's next order.
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { code } = await request.json();
  const { data: coupon } = await supabaseAdmin
    .from("coupons")
    .select("id, discount_percent, uses, max_uses")
    .eq("code", code)
    .single();
  if (!coupon) return NextResponse.json({ error: "Invalid coupon" }, { status: 404 });

  if (coupon.uses >= coupon.max_uses) {
    return NextResponse.json({ error: "Coupon sold out" }, { status: 409 });
  }

  await supabaseAdmin.from("coupons").update({ uses: coupon.uses + 1 }).eq("id", coupon.id);
  await supabaseAdmin.from("coupon_redemptions").insert({ coupon_id: coupon.id, user_id: user.id });

  return NextResponse.json({ discount_percent: coupon.discount_percent });
}
