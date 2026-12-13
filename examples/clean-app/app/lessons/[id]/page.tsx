import DOMPurify from "isomorphic-dompurify";
import Link from "next/link";
import { CommentForm } from "@/components/CommentForm";
import { CommentList } from "@/components/CommentList";
import { TutorChat } from "@/components/TutorChat";
import { createClient } from "@/lib/supabase/server";

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  // RLS returns paid lessons only to active subscribers.
  const { data: lesson } = await supabase.from("lessons").select("id, title, body_html").eq("id", id).single();

  if (!lesson) {
    return (
      <section>
        <h1>This lesson is for subscribers</h1>
        <Link href="/billing">See plans</Link>
      </section>
    );
  }

  const { data: comments } = await supabase.from("comments").select("id, body, created_at").eq("lesson_id", lesson.id).order("created_at");

  // Lessons are written by admins in a rich text editor; the HTML is still sanitized.
  const safeHtml = DOMPurify.sanitize(lesson.body_html);

  return (
    <article>
      <h1>{lesson.title}</h1>
      <div dangerouslySetInnerHTML={{ __html: safeHtml }} />
      <TutorChat lessonId={lesson.id} />
      <CommentList comments={comments ?? []} />
      <CommentForm lessonId={lesson.id} />
    </article>
  );
}
