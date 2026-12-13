import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

type CartItem = { productId: string; name: string; price: number; quantity: number };

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { items }: { items: CartItem[] } = await request.json();
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const { data: order } = await supabaseAdmin
    .from("orders")
    .insert({ user_id: user.id, items, total_cents: total, status: "pending" })
    .select("id")
    .single();

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: items.map((item) => ({
      quantity: item.quantity,
      price_data: { currency: "brl", product_data: { name: item.name }, unit_amount: item.price },
    })),
    metadata: { order_id: order!.id },
    success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/orders/${order!.id}`,
    cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/cart`,
  });

  return NextResponse.json({ url: session.url });
}
