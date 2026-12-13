"use client";

import { updateProfile } from "@/app/account/actions";
import { Button } from "./Button";

export function ProfileForm({ fullName }: { fullName: string }) {
  return (
    <form action={async (formData) => { await updateProfile(formData); }}>
      <input name="fullName" defaultValue={fullName} maxLength={100} />
      <Button type="submit">Save</Button>
    </form>
  );
}
