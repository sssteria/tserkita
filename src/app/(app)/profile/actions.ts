"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { consultationSchema, type ConsultationInput } from "@/lib/validation/consultation";

const photoPrefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/instructor-photos/`;

/** Instructors may edit their specialization and photo; admins may edit anyone's (other fields: admin pages). */
export async function updateInstructorProfile(input: {
  instructorId: string;
  specialization: string;
  photoUrl: string | null;
}): Promise<ActionResult> {
  const parsed = z
    .object({
      instructorId: z.uuid(),
      specialization: z.string().trim().max(120, "Keep it under 120 characters."),
      photoUrl: z
        .string()
        .refine((u) => u.startsWith(photoPrefix), "Invalid photo.")
        .nullable(),
    })
    .safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  const viewer = await getViewer();
  if (!viewer || (viewer.role !== "admin" && viewer.instructor?.id !== parsed.data.instructorId)) {
    return fail("You can only edit your own profile.");
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("instructors")
    .update({ specialization: parsed.data.specialization || null, photo_url: parsed.data.photoUrl })
    .eq("id", parsed.data.instructorId);
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return ok(undefined, "Profile saved.");
}

export async function saveConsultation(input: ConsultationInput): Promise<ActionResult> {
  const parsed = consultationSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  const v = parsed.data;
  const supabase = await createClient();
  const row = {
    instructor_id: v.instructorId,
    day_of_week: v.dayOfWeek,
    start_time: v.start,
    end_time: v.end,
    location: v.location || null,
    notes: v.notes || null,
  };
  // Row Level Security only lets the owner (or the admin) write these rows.
  const { error } = v.id
    ? await supabase.from("consultation_hours").update(row).eq("id", v.id)
    : await supabase.from("consultation_hours").insert(row);
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return ok(undefined, "Consultation hours saved.");
}

export async function deleteConsultation(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) return fail("Invalid entry.");
  const supabase = await createClient();
  const { error, count } = await supabase.from("consultation_hours").delete({ count: "exact" }).eq("id", id);
  if (error) return fail(error);
  if (!count) return fail("You can't remove this entry.");
  revalidatePath("/", "layout");
  return ok(undefined, "Removed.");
}
