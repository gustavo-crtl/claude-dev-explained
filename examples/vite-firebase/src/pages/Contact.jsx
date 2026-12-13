import { useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase.js";

// Contact form: name, e-mail, phone and message.
export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });

  async function submit(event) {
    event.preventDefault();
    await addDoc(collection(db, "messages"), { ...form, createdAt: serverTimestamp() });
  }

  return (
    <form onSubmit={submit}>
      {Object.keys(form).map((field) => (
        <input key={field} placeholder={field} value={form[field]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} />
      ))}
      <button>Enviar</button>
    </form>
  );
}
