"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { assertAdmin } from "@/lib/admin";
import { fail, ok, type ActionResult } from "@/lib/actions";

const schema = z
  .object({
    id: z.uuid().optional(),
    semesterId: z.uuid("Choose a semester."),
    instructorId: z.uuid("Choose an instructor."),
    courseId: z.uuid("Choose a course."),
    sectionId: z.uuid("Choose a section."),
    roomId: z.uuid("Choose a room."),
    dayOfWeek: z.coerce.number().int().min(1).max(7),
    start: z.string().regex(/^\d{2}:\d{2}$/, "Choose a start time."),
    end: z.string().regex(/^\d{2}:\d{2}$/, "Choose an end time."),
  })
  .refine((v) => v.end > v.start, { path: ["end"], message: "End time must be after the start time." });

const OVERLAP: Record<string, string> = {
  schedules_no_room_overlap: "That room already has a class at this time.",
  schedules_no_instructor_overlap: "That instructor already has a class at this time.",
  schedules_no_section_overlap: "That section already has a class at this time.",
};

export async function saveSchedule(input: z.input<typeof schema>): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (e) {
    return fail(e);
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  const v = parsed.data;
  const row = {
    semester_id: v.semesterId,
    instructor_id: v.instructorId,
    course_id: v.courseId,
    section_id: v.sectionId,
    room_id: v.roomId,
    day_of_week: v.dayOfWeek,
    start_time: v.start,
    end_time: v.end,
  };
  const supabase = await createClient();
  const { error } = v.id
    ? await supabase.from("academic_schedules").update(row).eq("id", v.id)
    : await supabase.from("academic_schedules").insert({ ...row, is_sample: false });
  if (error) {
    const hit = Object.keys(OVERLAP).find((k) => error.message.includes(k));
    return fail(hit ? OVERLAP[hit] : error);
  }
  revalidatePath("/", "layout");
  return ok(undefined, v.id ? "Schedule updated." : "Class added to the schedule.");
}

export async function deleteSchedule(id: string): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (e) {
    return fail(e);
  }
  if (!z.uuid().safeParse(id).success) return fail("Invalid schedule.");
  const supabase = await createClient();
  const { error } = await supabase.from("academic_schedules").delete().eq("id", id);
  if (error) return fail(error.code === "23503" ? "This class has occupancy or release records, so it can't be deleted." : error);
  revalidatePath("/", "layout");
  return ok(undefined, "Class removed from the schedule.");
}
