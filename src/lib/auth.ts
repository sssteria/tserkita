import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/database.types";

export type Role = "student" | "instructor" | "admin";

export type Viewer = {
  userId: string;
  email: string;
  role: Role;
  fullName: string;
  isActive: boolean;
  mustChangePassword: boolean;
  instructor: Pick<Tables<"instructors">, "id" | "full_name" | "photo_url" | "is_active"> | null;
};

/** The signed-in user with their TSERKITA profile. Cached per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  // getClaims verifies the session JWT (locally when the project uses asymmetric signing keys),
  // avoiding a round trip to the Auth server on every page.
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (!claims?.sub) return null;
  const userId = claims.sub;

  // Profile and instructor record in parallel (one round trip instead of two in sequence).
  const [{ data: profile }, { data: instructorRow }] = await Promise.all([
    supabase.from("profiles").select("role, full_name, is_active").eq("id", userId).maybeSingle(),
    supabase.from("instructors").select("id, full_name, photo_url, is_active").eq("profile_id", userId).maybeSingle(),
  ]);
  if (!profile) return null;
  const instructor: Viewer["instructor"] = profile.role === "instructor" ? instructorRow : null;
  const meta = (claims.user_metadata ?? {}) as Record<string, unknown>;

  return {
    userId,
    email: typeof claims.email === "string" ? claims.email : "",
    role: profile.role,
    fullName: profile.full_name,
    isActive: profile.is_active && (profile.role !== "instructor" || !!instructor?.is_active),
    mustChangePassword: meta.must_change_password === true,
    instructor,
  };
});

/** Use in pages: guarantees a signed-in, active user (optionally with one of the given roles). */
export async function requireViewer(roles?: Role[]) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (!viewer.isActive) redirect("/auth/inactive");
  if (roles && !roles.includes(viewer.role)) redirect("/");
  return viewer;
}
