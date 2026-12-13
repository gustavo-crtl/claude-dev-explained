import { useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { auth, db } from "../lib/firebase.js";
import { explain } from "../lib/tutor.js";

// Subscribers' lessons. Free users see the paywall.
export default function Premium() {
  const [plan, setPlan] = useState("free");
  const [lessons, setLessons] = useState([]);
  const [answer, setAnswer] = useState("");

  useEffect(() => {
    async function load() {
      const profile = await getDoc(doc(db, "users", auth.currentUser.uid));
      setPlan(profile.data()?.plan ?? "free");
      const snapshot = await getDocs(collection(db, "premiumLessons"));
      setLessons(snapshot.docs.map((lesson) => ({ id: lesson.id, ...lesson.data() })));
    }
    load();
  }, []);

  if (plan !== "pro") return <p>Assine o plano Pro para ver as aulas.</p>;

  return (
    <main>
      {lessons.map((lesson) => (
        <article key={lesson.id}>
          <h2>{lesson.title}</h2>
          <p>{lesson.body}</p>
          <button onClick={async () => setAnswer(await explain(lesson.body, "Explique melhor"))}>Explicar</button>
        </article>
      ))}
      <p>{answer}</p>
    </main>
  );
}
