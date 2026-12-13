"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/format";

// Shopping assistant that answers questions about the products.
export default function ChatBox() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");

  async function ask() {
    const apiKey = process.env.NEXT_PUBLIC_OPENAI_API_KEY;
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: `You help customers. Free shipping above ${formatPrice(20000)}.` },
          { role: "user", content: question },
        ],
      }),
    });
    const data = await response.json();
    setAnswer(data.choices?.[0]?.message?.content ?? "");
  }

  return (
    <section>
      <input value={question} onChange={(event) => setQuestion(event.target.value)} />
      <button onClick={ask}>Perguntar</button>
      <p>{answer}</p>
    </section>
  );
}
