import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";

export default async function AdminUsersPage() {
  if (!(await requireAdmin())) notFound();

  const { data: users } = await supabaseAdmin.from("profiles").select("id, full_name, role").order("full_name");

  return (
    <section>
      <h1>Users</h1>
      <table>
        <tbody>
          {(users ?? []).map((user) => (
            <tr key={user.id}><td>{user.full_name}</td><td>{user.role}</td></tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
