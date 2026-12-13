"use client";

import { useState } from "react";
import { Button } from "./Button";

// Talks to /api/tutor; the OpenAI key never reaches the browser.
export function TutorChat({ lessonId }: { lessonId: string }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");

  async function ask() {
    const response = await fetch("/api/tutor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId, question }),
    });
    const data = await response.json();
    setAnswer(response.ok ? data.answer : data.error);
  }

  return (
    <aside>
      <input value={question} maxLength={1000} onChange={(event) => setQuestion(event.target.value)} />
      <Button onClick={ask}>Ask the tutor</Button>
      <p>{answer}</p>
    </aside>
  );
}
