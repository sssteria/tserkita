"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormError, FormField } from "@/components/common/form-field";
import { Spinner } from "@/components/common/spinner";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (sent) {
    return (
      <p className="rounded-xl border bg-card p-4 text-sm shadow-[var(--shadow-soft)]">
        If an account exists for <b>{email}</b>, a reset link is on its way.
      </p>
    );
  }
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback?next=/auth/set-password`,
        });
        setBusy(false);
        if (error) setError(error.message);
        else setSent(true);
      }}
    >
      <FormError message={error} />
      <FormField label="Email" htmlFor="email">
        <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </FormField>
      <Button type="submit" size="lg" disabled={busy || !email}>
        {busy && <Spinner />} Send reset link
      </Button>
    </form>
  );
}
