"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { assertAdmin } from "@/lib/admin";
import { fail, ok, type ActionResult } from "@/lib/actions";

const optUuid = z.preprocess((v) => (v === "" ? null : v), z.uuid().nullable());
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.");

const SCHEMAS = {
  departments: z.object({ name: z.string().trim().min(2, "Enter a name.").max(120) }),
  programs: z.object({
    code: z.string().trim().min(2, "Enter a code.").max(20).toUpperCase(),
    name: z.string().trim().min(3, "Enter a name.").max(160),
    department_id: optUuid,
  }),
  courses: z.object({
    code: z.string().trim().min(2, "Enter a course code.").max(30).toUpperCase(),
    title: z.string().trim().min(2, "Enter a title.").max(160),
    program_id: optUuid,
  }),
  sections: z.object({
    name: z.string().trim().min(1, "Enter a section name.").max(40),
    program_id: optUuid,
    year_level: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(1).max(5).nullable()),
  }),
  academic_years: z.object({ label: z.string().trim().regex(/^\d{4}-\d{4}$/, "Use the format 2026-2027.") }),
  semesters: z
    .object({
      academic_year_id: z.uuid("Choose an academic year."),
      term: z.enum(["first", "second", "summer"]),
      start_date: date,
      end_date: date,
    })
    .refine((v) => v.end_date > v.start_date, { path: ["end_date"], message: "End date must be after the start date." }),
} as const;

export type AcademicKind = keyof typeof SCHEMAS;

export async function saveAcademic(kind: AcademicKind, id: string | null, values: Record<string, unknown>): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (e) {
    return fail(e);
  }
  const schema = SCHEMAS[kind];
  if (!schema) return fail("Unknown record type.");
  const parsed = schema.safeParse(values);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  const supabase = await createClient();
  // Table name comes from the whitelist above, never from raw user input.
  const table = supabase.from(kind) as unknown as {
    insert: (v: unknown) => Promise<{ error: unknown }>;
    update: (v: unknown) => { eq: (c: string, v: string) => Promise<{ error: unknown }> };
  };
  const { error } = id ? await table.update(parsed.data).eq("id", id) : await table.insert(parsed.data);
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return ok(undefined, "Saved.");
}

export async function deleteAcademic(kind: AcademicKind, id: string): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (e) {
    return fail(e);
  }
  if (!(kind in SCHEMAS) || !z.uuid().safeParse(id).success) return fail("Invalid record.");
  const supabase = await createClient();
  const { error } = await supabase.from(kind).delete().eq("id", id);
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return ok(undefined, "Deleted.");
}

export async function setCurrentSemester(id: string): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (e) {
    return fail(e);
  }
  if (!z.uuid().safeParse(id).success) return fail("Invalid semester.");
  const supabase = await createClient();
  const { error: e1 } = await supabase.from("semesters").update({ is_current: false }).eq("is_current", true).neq("id", id);
  if (e1) return fail(e1);
  const { error } = await supabase.from("semesters").update({ is_current: true }).eq("id", id);
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return ok(undefined, "Current semester updated.");
}
