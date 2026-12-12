"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { assertAdmin } from "@/lib/admin";
import { fail, ok, type ActionResult } from "@/lib/actions";

export async function setStudentActive(profileId: string, active: boolean): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (e) {
    return fail(e);
  }
  if (!z.uuid().safeParse(profileId).success) return fail("Invalid account.");
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ is_active: active }).eq("id", profileId).eq("role", "student");
  if (error) return fail(error);
  revalidatePath("/admin/students");
  return ok(undefined, active ? "Account activated." : "Account deactivated.");
}

export async function updateStudent(input: { profileId: string; programId: string; yearLevel: string }): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (e) {
    return fail(e);
  }
  const parsed = z
    .object({
      profileId: z.uuid(),
      programId: z.preprocess((v) => (v === "" ? null : v), z.uuid().nullable()),
      yearLevel: z.preprocess((v) => (v === "" ? null : Number(v)), z.number().int().min(1).max(5).nullable()),
    })
    .safeParse(input);
  if (!parsed.success) return fail("Please check the form.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("students")
    .update({ program_id: parsed.data.programId, year_level: parsed.data.yearLevel })
    .eq("profile_id", parsed.data.profileId);
  if (error) return fail(error);
  revalidatePath("/admin/students");
  return ok(undefined, "Student updated.");
}
