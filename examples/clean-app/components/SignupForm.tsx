"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import { Button } from "./Button";

// Only email and password are sent; the profile row starts with role 'student' by default.
export function SignupForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  async function signUp() {
    const { error } = await createClient().auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/api/auth/callback` },
    });
    setMessage(error ? "Could not sign up" : "Check your email to confirm");
  }

  return (
    <div>
      <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
      <input type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} />
      <Button onClick={signUp}>Create account</Button>
      <p>{message}</p>
    </div>
  );
}
