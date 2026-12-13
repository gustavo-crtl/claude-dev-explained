import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";

export default async function AdminPage() {
  if (!(await requireAdmin())) notFound();

  return (
    <section>
      <h1>Admin</h1>
      <Link href="/admin/users">Users</Link>
    </section>
  );
}
