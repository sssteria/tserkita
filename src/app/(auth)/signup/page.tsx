import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata = { title: "Create account" };

export default async function SignupPage() {
  const supabase = await createClient();
  const [{ data: programs }, { data: domain }] = await Promise.all([
    supabase.from("programs").select("code, name").order("code"),
    supabase.rpc("signup_email_domain"),
  ]);
  return (
    <div>
      <h2 className="text-2xl font-semibold">Create a student account</h2>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        Students can view room status, schedules, and the instructor directory.
      </p>
      <SignupForm programs={programs ?? []} domain={domain ?? "dorsu.edu.ph"} />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
