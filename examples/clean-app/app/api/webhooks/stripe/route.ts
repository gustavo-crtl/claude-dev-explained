import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  // Stripe may send the same event twice; the primary key makes the second one a no-op.
  const { error: duplicate } = await supabaseAdmin.from("stripe_events").insert({ id: event.id });
  if (duplicate) return NextResponse.json({ received: true });

  if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const subscription = event.data.object as Stripe.Subscription;
    await supabaseAdmin.from("subscriptions").upsert({
      user_id: subscription.metadata.user_id,
      stripe_subscription_id: subscription.id,
      status: subscription.status,
      current_period_end: new Date(subscription.items.data[0].current_period_end * 1000).toISOString(),
    });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.payment_status === "paid") {
      await supabaseAdmin.from("orders").upsert({
        user_id: session.metadata!.user_id,
        course_id: session.metadata!.course_id,
        amount_cents: session.amount_total ?? 0,
        status: "paid",
        stripe_session_id: session.id,
      }, { onConflict: "stripe_session_id" });
    }
  }

  return NextResponse.json({ received: true });
}
