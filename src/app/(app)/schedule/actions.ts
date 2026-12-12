"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/actions";

export async function releaseOccurrence(scheduleId: string, date: string): Promise<ActionResult> {
  const parsed = z.object({ scheduleId: z.uuid(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).safeParse({ scheduleId, date });
  if (!parsed.success) return fail("Choose a valid date.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("release_schedule_occurrence", { p_schedule: scheduleId, p_date: date });
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return ok(undefined, "Class released. The room is now open for others at that time.");
}

export async function undoRelease(releaseId: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(releaseId).success) return fail("Invalid release.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("revoke_schedule_release", { p_release: releaseId });
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return ok(undefined, "Release undone. The room is protected for your class again.");
}
