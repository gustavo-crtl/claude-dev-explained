"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import { Button } from "./Button";

// Supabase Auth checks the password and limits sign-in attempts on its side.
export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function signIn() {
    const { error: signInError } = await createClient().auth.signInWithPassword({ email, password });
    if (signInError) return setError("Wrong email or password");
    router.push("/courses");
  }

  return (
    <div>
      <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
      <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
      <Button onClick={signIn}>Sign in</Button>
      <p>{error}</p>
    </div>
  );
}
