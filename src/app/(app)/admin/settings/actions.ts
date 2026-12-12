"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assertAdmin } from "@/lib/admin";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { settingsSchema, type SettingsInput } from "@/lib/validation/settings";

export async function saveSettings(input: SettingsInput): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (e) {
    return fail(e);
  }
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("system_settings")
    .update({
      open_time: d.open_time,
      close_time: d.close_time,
      operating_days: d.operating_days,
      grace_minutes: d.grace_minutes,
      early_checkin_minutes: d.early_checkin_minutes,
      open_noshow_to_walkins: d.open_noshow_to_walkins,
      require_reservation_approval: d.require_reservation_approval,
      max_advance_days: d.max_advance_days,
      min_reservation_minutes: d.min_reservation_minutes,
      max_reservation_minutes: d.max_reservation_minutes,
      student_email_domain: d.student_email_domain.toLowerCase(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", true);
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return ok(undefined, "Settings saved.");
}

export async function deleteSampleData(confirmText: string): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (e) {
    return fail(e);
  }
  if (confirmText !== "DELETE SAMPLE DATA") return fail("Type the confirmation text exactly.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_sample_data");
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return ok(undefined, "Sample data deleted.");
}
