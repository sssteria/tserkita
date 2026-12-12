import { Prohibit } from "@phosphor-icons/react/dist/ssr";
import { SignOutButton } from "@/components/auth/sign-out-button";

export const metadata = { title: "Account inactive" };

export default function InactivePage() {
  return (
    <div className="grid min-h-dvh place-items-center p-6">
      <div className="max-w-sm text-center">
        <Prohibit className="mx-auto size-10 text-destructive" />
        <h1 className="mt-3 text-xl font-semibold">Your account is inactive</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This account has been deactivated or is not set up yet. Please contact the FACET Dean&apos;s office.
        </p>
        <div className="mt-5">
          <SignOutButton variant="outline" />
        </div>
      </div>
    </div>
  );
}
