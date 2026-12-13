import Link from "next/link";

type Lesson = { id: string; title: string; position: number; is_free: boolean };

export function LessonList({ lessons }: { lessons: Lesson[] }) {
  return (
    <ol>
      {lessons.map((lesson) => (
        <li key={lesson.id}>
          <Link href={`/lessons/${lesson.id}`}>{lesson.title}</Link>
          {lesson.is_free ? " (free)" : ""}
        </li>
      ))}
    </ol>
  );
}
