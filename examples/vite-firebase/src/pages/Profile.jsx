import { useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase.js";

// Edits the user's profile document.
export default function Profile() {
  const [form, setForm] = useState({ displayName: "", photoURL: "" });

  async function save(event) {
    event.preventDefault();
    await updateDoc(doc(db, "users", auth.currentUser.uid), form);
  }

  return (
    <form onSubmit={save}>
      <input value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} />
      <input value={form.photoURL} onChange={(event) => setForm({ ...form, photoURL: event.target.value })} />
      <button>Salvar</button>
    </form>
  );
}
