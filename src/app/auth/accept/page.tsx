"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Spinner } from "@/components/common/spinner";

/** Completes invite / magic links that put the session tokens in the URL hash. */
export default function AcceptPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const query = new URLSearchParams(window.location.search);
    const next = query.get("next") ?? "/";
    const access_token = hash.get("access_token");
    const refresh_token = hash.get("refresh_token");
    const type = hash.get("type");
    const supabase = createClient();
    (async () => {
      if (hash.get("error_description")) {
        setError(hash.get("error_description"));
        return;
      }
      if (!access_token || !refresh_token) {
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          setError("This link is invalid or has expired.");
          return;
        }
      } else {
        const { error } = await supabase.auth.setSession({ access_token, refresh_token });
        if (error) {
          setError(error.message);
          return;
        }
      }
      router.replace(type === "invite" || type === "recovery" ? "/auth/set-password" : next);
      router.refresh();
    })();
  }, [router]);

  return (
    <div className="grid min-h-dvh place-items-center p-6 text-center">
      {error ? (
        <div>
          <p className="font-medium">{error}</p>
          <a className="mt-2 inline-block text-sm text-primary hover:underline" href="/login">
            Back to sign in
          </a>
        </div>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner /> Signing you in…
        </p>
      )}
    </div>
  );
}
