import { CourseCard } from "@/components/CourseCard";
import { createClient } from "@/lib/supabase/server";

export default async function CoursesPage() {
  const supabase = await createClient();
  const { data: courses } = await supabase.from("courses").select("id, slug, title, summary, price_cents").order("title");

  return (
    <section>
      <h1>Courses</h1>
      {(courses ?? []).map((course) => <CourseCard key={course.id} course={course} />)}
    </section>
  );
}
