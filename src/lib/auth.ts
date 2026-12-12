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
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, is_active")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return null;

  let instructor: Viewer["instructor"] = null;
  if (profile.role === "instructor") {
    const { data } = await supabase
      .from("instructors")
      .select("id, full_name, photo_url, is_active")
      .eq("profile_id", user.id)
      .maybeSingle();
    instructor = data;
  }

  return {
    userId: user.id,
    email: user.email ?? "",
    role: profile.role,
    fullName: profile.full_name,
    isActive: profile.is_active && (profile.role !== "instructor" || !!instructor?.is_active),
    mustChangePassword: user.user_metadata?.must_change_password === true,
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
