import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Lists every customer for the admin dashboard.
export async function GET() {
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("id, email, full_name, phone, role, plan");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

// Changes a customer's role or plan.
export async function PATCH(request: Request) {
  const { id, role, plan } = await request.json();
  const { error } = await supabaseAdmin.from("profiles").update({ role, plan }).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
