"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

// Members-only discounts. The plan flag is saved in the browser after checkout.
export default function PremiumPage() {
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    setIsPremium(localStorage.getItem("plan") === "premium");
  }, []);

  if (!isPremium) {
    return (
      <main>
        <p>Área exclusiva para assinantes.</p>
        <Link href="/assinar">Assinar</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>Descontos de assinante</h1>
      <p>Cupom do mês: VIP40 (40% em toda a loja).</p>
    </main>
  );
}
