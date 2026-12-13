import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { stripe } from "@/lib/stripe";
import { checkoutSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const context = await requireUser();
  if (!context) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const parsed = checkoutSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  // The price comes from the database and from Stripe, never from the browser.
  const { data: course } = await context.supabase
    .from("courses")
    .select("id, stripe_price_id, price_cents")
    .eq("id", parsed.data.courseId)
    .single();
  if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: course.stripe_price_id, quantity: 1 }],
    allow_promotion_codes: true,
    client_reference_id: context.user.id,
    metadata: { user_id: context.user.id, course_id: course.id },
    success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/billing?status=success`,
    cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/courses`,
  });

  return NextResponse.json({ url: session.url });
}
