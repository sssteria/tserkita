"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { assertAdmin } from "@/lib/admin";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { logAdminAction, requireAdminClient, tempPassword } from "@/lib/accounts";

const schema = z.object({
  id: z.uuid().optional(),
  fullName: z.string().trim().min(3, "Enter the full name.").max(120),
  email: z.email("Enter a valid email.").transform((e) => e.trim().toLowerCase()),
  programId: z.preprocess((v) => (v === "" ? null : v), z.uuid().nullable()),
  specialization: z.string().trim().max(120).optional(),
  courseIds: z.array(z.uuid()).max(50),
});

export async function saveInstructor(input: z.input<typeof schema>): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (e) {
    return fail(e);
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  const v = parsed.data;
  const supabase = await createClient();
  const row = { full_name: v.fullName, email: v.email, program_id: v.programId, specialization: v.specialization || null };

  let id = v.id;
  if (id) {
    const { error } = await supabase.from("instructors").update(row).eq("id", id);
    if (error) return fail(error);
  } else {
    const { data, error } = await supabase.from("instructors").insert({ ...row, is_sample: false }).select("id").single();
    if (error) return fail(error);
    id = data.id;
  }

  // Replace course assignments.
  const { error: delErr } = await supabase.from("instructor_courses").delete().eq("instructor_id", id);
  if (delErr) return fail(delErr);
  if (v.courseIds.length) {
    const { error } = await supabase.from("instructor_courses").insert(v.courseIds.map((course_id) => ({ instructor_id: id!, course_id })));
    if (error) return fail(error);
  }
  revalidatePath("/", "layout");
  return ok(undefined, v.id ? "Instructor updated." : "Instructor added. Create a login so they can sign in.");
}

export async function setInstructorActive(id: string, active: boolean): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (e) {
    return fail(e);
  }
  if (!z.uuid().safeParse(id).success) return fail("Invalid instructor.");
  const supabase = await createClient();
  const { data: inst, error } = await supabase.from("instructors").update({ is_active: active }).eq("id", id).select("profile_id").single();
  if (error) return fail(error);
  if (inst.profile_id) {
    const { error: pErr } = await supabase.from("profiles").update({ is_active: active }).eq("id", inst.profile_id);
    if (pErr) return fail(pErr);
  }
  revalidatePath("/", "layout");
  return ok(undefined, active ? "Instructor activated." : "Instructor deactivated. Any active room session was ended.");
}

/** Creates a Supabase Auth login for an instructor record with a one-time temporary password. */
export async function createInstructorLogin(id: string): Promise<ActionResult<{ email: string; password: string }>> {
  let viewer;
  try {
    viewer = await assertAdmin();
  } catch (e) {
    return fail(e);
  }
  if (!z.uuid().safeParse(id).success) return fail("Invalid instructor.");
  const supabase = await createClient();
  const { data: inst } = await supabase.from("instructors").select("id, full_name, email, profile_id, is_active").eq("id", id).single();
  if (!inst) return fail("Instructor not found.");
  if (inst.profile_id) return fail("This instructor already has a login.");
  if (!inst.is_active) return fail("Activate the instructor first.");

  try {
    const admin = requireAdminClient();
    const password = tempPassword();
    const { data, error } = await admin.auth.admin.createUser({
      email: inst.email,
      password,
      email_confirm: true,
      app_metadata: { role: "instructor", instructor_id: inst.id },
      user_metadata: { full_name: inst.full_name, must_change_password: true },
    });
    if (error) return fail(error.message.includes("already") ? "A login with this email already exists." : error.message);
    await logAdminAction(viewer.userId, "account.create_login", "instructor", inst.id, { email: inst.email, user_id: data.user?.id });
    revalidatePath("/", "layout");
    return ok({ email: inst.email, password });
  } catch (e) {
    return fail(e);
  }
}

/** Sets a new temporary password for any non-admin account (instructor or student). */
export async function resetUserPassword(profileId: string): Promise<ActionResult<{ email: string; password: string }>> {
  let viewer;
  try {
    viewer = await assertAdmin();
  } catch (e) {
    return fail(e);
  }
  if (!z.uuid().safeParse(profileId).success) return fail("Invalid account.");
  const supabase = await createClient();
  const { data: prof } = await supabase.from("profiles").select("id, email, role").eq("id", profileId).single();
  if (!prof || prof.role === "admin") return fail("This account can't be reset here.");
  try {
    const admin = requireAdminClient();
    const password = tempPassword();
    const { error } = await admin.auth.admin.updateUserById(profileId, { password, user_metadata: { must_change_password: true } });
    if (error) return fail(error.message);
    await logAdminAction(viewer.userId, "account.reset_password", "profile", profileId, { email: prof.email });
    return ok({ email: prof.email, password });
  } catch (e) {
    return fail(e);
  }
}
