"use client";

import { useState } from "react";
import { Button } from "./Button";

export function CommentForm({ lessonId }: { lessonId: string }) {
  const [body, setBody] = useState("");
  const [status, setStatus] = useState("");

  async function submit() {
    const response = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId, body }),
    });
    setStatus(response.ok ? "Saved" : "Could not save");
    if (response.ok) setBody("");
  }

  return (
    <div>
      <textarea value={body} maxLength={2000} onChange={(event) => setBody(event.target.value)} />
      <Button onClick={submit}>Comment</Button>
      <p>{status}</p>
    </div>
  );
}
