import "server-only";
import { createClient } from "@/lib/supabase/server";

// Returns the signed-in user and a client that acts as them, or null.
export async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  return { supabase, user };
}

// The role is read from the database on every call, never from the request or the token.
export async function requireAdmin() {
  const context = await requireUser();
  if (!context) return null;
  const { data: profile } = await context.supabase
    .from("profiles")
    .select("role")
    .eq("id", context.user.id)
    .single();
  if (profile?.role !== "admin") return null;
  return context;
}
