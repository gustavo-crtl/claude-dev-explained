import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/ProfileForm";
import { requireUser } from "@/lib/auth";

export default async function AccountPage() {
  const context = await requireUser();
  if (!context) redirect("/login");

  const { data: profile } = await context.supabase.from("profiles").select("full_name").eq("id", context.user.id).single();

  return (
    <section>
      <h1>Your account</h1>
      <p>{context.user.email}</p>
      <ProfileForm fullName={profile?.full_name ?? ""} />
    </section>
  );
}
