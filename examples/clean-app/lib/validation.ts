import { z } from "zod";

export const checkoutSchema = z.object({
  courseId: z.string().uuid(),
  couponCode: z.string().trim().min(3).max(32).optional(),
});

export const couponSchema = z.object({
  code: z.string().trim().min(3).max(32),
});

export const commentSchema = z.object({
  lessonId: z.string().uuid(),
  body: z.string().trim().min(1).max(2000),
});

export const tutorSchema = z.object({
  lessonId: z.string().uuid(),
  question: z.string().trim().min(1).max(1000),
});

// Only the fields a user may change about themselves.
export const profileSchema = z.object({
  fullName: z.string().trim().min(1).max(100),
});
