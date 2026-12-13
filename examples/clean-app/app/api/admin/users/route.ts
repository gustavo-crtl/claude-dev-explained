import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET() {
  const context = await requireAdmin();
  if (!context) return NextResponse.json({ error: "Admins only" }, { status: 403 });

  const { data } = await supabaseAdmin.from("profiles").select("id, full_name, role").order("full_name");
  return NextResponse.json(data ?? []);
}
