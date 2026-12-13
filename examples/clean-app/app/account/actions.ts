"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { profileSchema } from "@/lib/validation";

// Only full_name is read from the form; role and other columns are never taken from it.
export async function updateProfile(formData: FormData) {
  const context = await requireUser();
  if (!context) return { error: "Sign in first" };

  const parsed = profileSchema.safeParse({ fullName: formData.get("fullName") });
  if (!parsed.success) return { error: "Invalid name" };

  const { error } = await context.supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName })
    .eq("id", context.user.id);
  if (error) return { error: "Could not save" };

  revalidatePath("/account");
  return { ok: true };
}
