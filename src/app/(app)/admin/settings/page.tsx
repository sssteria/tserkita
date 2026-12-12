import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/common/page-header";
import { SettingsForm } from "@/components/admin/settings-form";
import { toHHMM } from "@/lib/time";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireViewer(["admin"]);
  const supabase = await createClient();
  const [{ data: s, error }, { count: instructors }, { count: schedules }] = await Promise.all([
    supabase.from("system_settings").select("*").single(),
    supabase.from("instructors").select("id", { count: "exact", head: true }).eq("is_sample", true),
    supabase.from("academic_schedules").select("id", { count: "exact", head: true }).eq("is_sample", true),
  ]);
  if (error || !s) return <p className="text-sm text-destructive">Could not load settings: {error?.message}</p>;
  return (
    <>
      <PageHeader title="Settings" description="Rules that apply to the whole building." />
      <SettingsForm
        sampleCounts={{ instructors: instructors ?? 0, schedules: schedules ?? 0 }}
        initial={{
          open_time: toHHMM(s.open_time),
          close_time: toHHMM(s.close_time),
          operating_days: s.operating_days,
          grace_minutes: s.grace_minutes,
          early_checkin_minutes: s.early_checkin_minutes,
          open_noshow_to_walkins: s.open_noshow_to_walkins,
          require_reservation_approval: s.require_reservation_approval,
          max_advance_days: s.max_advance_days,
          min_reservation_minutes: s.min_reservation_minutes,
          max_reservation_minutes: s.max_reservation_minutes,
          student_email_domain: s.student_email_domain,
        }}
      />
    </>
  );
}
