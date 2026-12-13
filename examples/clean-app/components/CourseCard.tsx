import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { Card } from "./Card";

type Course = { id: string; slug: string; title: string; summary: string | null; price_cents: number };

export function CourseCard({ course }: { course: Course }) {
  return (
    <Card title={course.title}>
      <p>{course.summary}</p>
      <p>{formatPrice(course.price_cents)} per month</p>
      <Link href={`/courses/${course.slug}`}>Open</Link>
    </Card>
  );
}
