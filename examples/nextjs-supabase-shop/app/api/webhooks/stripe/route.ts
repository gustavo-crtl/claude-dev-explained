import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Stripe calls this after the customer pays.
export async function POST(request: Request) {
  const event = await request.json();

  if (event.type === "checkout.session.completed") {
    const orderId = event.data.object.metadata.order_id;
    await supabaseAdmin.from("orders").update({ status: "paid" }).eq("id", orderId);
  }

  if (event.type === "customer.subscription.created") {
    const userId = event.data.object.metadata.user_id;
    await supabaseAdmin.from("profiles").update({ plan: "premium" }).eq("id", userId);
  }

  return NextResponse.json({ received: true });
}
