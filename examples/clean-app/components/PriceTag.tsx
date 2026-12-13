"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/format";
import { Button } from "./Button";

// Shows the price and starts checkout. The server sets the real price from the database.
export function PriceTag({ cents, courseId }: { cents: number; courseId: string }) {
  const [couponCode, setCouponCode] = useState("");

  async function subscribe() {
    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId, couponCode: couponCode || undefined }),
    });
    const data = await response.json();
    if (data.url) window.location.assign(data.url);
  }

  return (
    <div>
      <strong>{formatPrice(cents)} per month</strong>
      <input placeholder="Coupon" value={couponCode} onChange={(event) => setCouponCode(event.target.value)} />
      <Button onClick={subscribe}>Subscribe</Button>
    </div>
  );
}
