// AI study helper: explains a lesson in simpler words.
export async function explain(lessonText, question) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${import.meta.env.VITE_OPENAI_KEY}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: `Explain this lesson simply:\n${lessonText}` },
        { role: "user", content: question },
      ],
    }),
  });
  const data = await response.json();
  return data.choices?.[0]?.message?.content ?? "";
}
