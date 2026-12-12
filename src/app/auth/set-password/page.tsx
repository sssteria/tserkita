import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { getViewer } from "@/lib/auth";
import { SetPasswordForm } from "@/components/auth/set-password-form";

export const metadata = { title: "Set your password" };

export default async function SetPasswordPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  return (
    <div className="grid min-h-dvh place-items-center px-5 py-10">
      <div className="w-full max-w-sm">
        <Logo />
        <h1 className="mt-8 text-2xl font-semibold">Set a new password</h1>
        <p className="mt-1 mb-6 text-sm text-muted-foreground">
          {viewer.mustChangePassword
            ? "Your account was created with a temporary password. Choose your own to continue."
            : `Signed in as ${viewer.email}.`}
        </p>
        <SetPasswordForm />
      </div>
    </div>
  );
}
