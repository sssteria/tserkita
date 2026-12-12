"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { EnvelopeSimple } from "@phosphor-icons/react/dist/ssr";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { FormError, FormField } from "@/components/common/form-field";
import { Spinner } from "@/components/common/spinner";

type Program = { code: string; name: string };

export function SignupForm({ programs, domain }: { programs: Program[]; domain: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const schema = z
    .object({
      fullName: z.string().trim().min(3, "Enter your full name.").max(120),
      email: z
        .email("Enter a valid email address.")
        .refine((e) => e.toLowerCase().endsWith("@" + domain.toLowerCase()), `Use your @${domain} email address.`),
      programCode: z.string().min(1, "Choose your program."),
      password: z.string().min(8, "Use at least 8 characters."),
      confirm: z.string(),
    })
    .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match." });

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { fullName: "", email: "", programCode: "", password: "", confirm: "" },
  });

  async function onSubmit(v: z.infer<typeof schema>) {
    setError(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email: v.email.trim().toLowerCase(),
      password: v.password,
      options: {
        data: { full_name: v.fullName.trim(), program_code: v.programCode },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setError(
        error.message.includes("Database error")
          ? `We couldn't create your account. Make sure you're using your @${domain} email.`
          : error.message,
      );
      return;
    }
    if (data.session) {
      router.replace("/");
      router.refresh();
    } else {
      setSentTo(v.email);
    }
  }

  if (sentTo) {
    return (
      <div className="rounded-xl border bg-card p-5 text-center shadow-[var(--shadow-soft)]">
        <EnvelopeSimple className="mx-auto size-8 text-primary" />
        <h3 className="mt-3 font-semibold">Check your email</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          We sent a confirmation link to <span className="font-medium text-foreground">{sentTo}</span>. Open it to finish
          creating your account.
        </p>
      </div>
    );
  }

  const { errors, isSubmitting } = form.formState;
  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4" noValidate>
      <FormError message={error} />
      <FormField label="Full name" htmlFor="fullName" error={errors.fullName?.message}>
        <Input id="fullName" autoComplete="name" {...form.register("fullName")} aria-invalid={!!errors.fullName} />
      </FormField>
      <FormField label="School email" htmlFor="email" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" placeholder={`name@${domain}`} {...form.register("email")} aria-invalid={!!errors.email} />
      </FormField>
      <FormField label="Program" htmlFor="programCode" error={errors.programCode?.message}>
        <NativeSelect id="programCode" {...form.register("programCode")} aria-invalid={!!errors.programCode}>
          <option value="">Choose your program</option>
          {programs.map((p) => (
            <option key={p.code} value={p.code}>
              {p.code} · {p.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Password" htmlFor="password" error={errors.password?.message}>
          <Input id="password" type="password" autoComplete="new-password" {...form.register("password")} aria-invalid={!!errors.password} />
        </FormField>
        <FormField label="Confirm password" htmlFor="confirm" error={errors.confirm?.message}>
          <Input id="confirm" type="password" autoComplete="new-password" {...form.register("confirm")} aria-invalid={!!errors.confirm} />
        </FormField>
      </div>
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting && <Spinner />} Create student account
      </Button>
    </form>
  );
}
