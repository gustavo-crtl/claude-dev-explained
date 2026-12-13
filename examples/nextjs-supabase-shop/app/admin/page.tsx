import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Protected on purpose: the middleware requires a session and this page
// checks the role on the server before reading anything.
export default async function AdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") redirect("/");

  const { data: orders } = await supabaseAdmin.from("orders").select("id, total_cents, status");
  return (
    <main>
      <h1>Pedidos</h1>
      <ul>{orders?.map((order) => <li key={order.id}>{order.id}: {order.status}</li>)}</ul>
    </main>
  );
}
