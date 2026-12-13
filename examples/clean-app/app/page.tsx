import Link from "next/link";
import { CourseCard } from "@/components/CourseCard";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: courses } = await supabase.from("courses").select("id, slug, title, summary, price_cents").limit(3);

  return (
    <section>
      <h1>Learn at your own pace</h1>
      <div>{(courses ?? []).map((course) => <CourseCard key={course.id} course={course} />)}</div>
      <Link href="/courses">See all courses</Link>
    </section>
  );
}
