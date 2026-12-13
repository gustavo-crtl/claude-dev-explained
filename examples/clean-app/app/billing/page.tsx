import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { formatDate, formatPrice } from "@/lib/format";
import { isActive } from "@/lib/plans";

export default async function BillingPage() {
  const context = await requireUser();
  if (!context) redirect("/login");

  const { data: subscription } = await context.supabase
    .from("subscriptions")
    .select("status, current_period_end")
    .eq("user_id", context.user.id)
    .maybeSingle();
  const { data: orders } = await context.supabase
    .from("orders")
    .select("id, amount_cents, status, created_at")
    .eq("user_id", context.user.id)
    .order("created_at", { ascending: false });

  return (
    <section>
      <h1>Billing</h1>
      <p>{isActive(subscription) ? `Active until ${formatDate(subscription!.current_period_end)}` : "No active plan"}</p>
      <ul>
        {(orders ?? []).map((order) => (
          <li key={order.id}>{formatDate(order.created_at)}: {formatPrice(order.amount_cents)} ({order.status})</li>
        ))}
      </ul>
    </section>
  );
}
