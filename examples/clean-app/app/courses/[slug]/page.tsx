import { notFound } from "next/navigation";
import { LessonList } from "@/components/LessonList";
import { PriceTag } from "@/components/PriceTag";
import { createClient } from "@/lib/supabase/server";

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: course } = await supabase.from("courses").select("id, title, summary, price_cents").eq("slug", slug).single();
  if (!course) notFound();

  // Titles only; the lesson body is loaded on the lesson page, where RLS decides access.
  const { data: lessons } = await supabase.from("lessons").select("id, title, position, is_free").eq("course_id", course.id).order("position");

  return (
    <article>
      <h1>{course.title}</h1>
      <p>{course.summary}</p>
      <PriceTag cents={course.price_cents} courseId={course.id} />
      <LessonList lessons={lessons ?? []} />
    </article>
  );
}
