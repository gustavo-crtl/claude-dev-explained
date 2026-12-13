import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv();

// 20 tutor questions per user per hour.
export const tutorLimit = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(20, "1 h"), prefix: "tutor" });

// 10 coupon attempts per user per hour, so codes cannot be guessed.
export const couponLimit = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(10, "1 h"), prefix: "coupon" });
