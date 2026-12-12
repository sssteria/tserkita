import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div>
      <h2 className="text-2xl font-semibold">Sign in</h2>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Use your DOrSU account to continue.</p>
      <Suspense>
        <LoginForm />
      </Suspense>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Student without an account?{" "}
        <Link href="/signup" className="font-medium text-primary hover:underline">
          Create one
        </Link>
      </p>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Instructor accounts are created by the Dean&apos;s office.
      </p>
    </div>
  );
}
