"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormError, FormField } from "@/components/common/form-field";
import { Spinner } from "@/components/common/spinner";
import { DAYS } from "@/lib/time";
import { cn } from "@/lib/utils";
import { deleteSampleData, saveSettings } from "@/app/(app)/admin/settings/actions";
import type { SettingsInput } from "@/lib/validation/settings";

type NumKey = "grace_minutes" | "early_checkin_minutes" | "max_advance_days" | "min_reservation_minutes" | "max_reservation_minutes";

export function SettingsForm({ initial, sampleCounts }: { initial: SettingsInput; sampleCounts: { instructors: number; schedules: number } }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [delOpen, setDelOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  const set = <K extends keyof SettingsInput>(k: K, val: SettingsInput[K]) => setV((s) => ({ ...s, [k]: val }));
  const num = (k: NumKey, label: string, hint?: string) => (
    <FormField label={label} htmlFor={k} hint={hint}>
      <Input id={k} type="number" inputMode="numeric" value={String(v[k])} onChange={(e) => set(k, e.target.value as unknown as number)} />
    </FormField>
  );
  const days = v.operating_days as number[];
  const hasSample = sampleCounts.instructors + sampleCounts.schedules > 0;

  return (
    <div className="space-y-6">
      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          start(async () => {
            const res = await saveSettings(v);
            if (!res.ok) return setError(res.error);
            toast.success(res.message);
            router.refresh();
          });
        }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Building hours</CardTitle>
            <CardDescription>Reservations and occupancy are only allowed inside these hours (Asia/Manila time).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Opens" htmlFor="open_time">
                <Input id="open_time" type="time" value={v.open_time} onChange={(e) => set("open_time", e.target.value)} />
              </FormField>
              <FormField label="Closes" htmlFor="close_time">
                <Input id="close_time" type="time" value={v.close_time} onChange={(e) => set("close_time", e.target.value)} />
              </FormField>
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Operating days</legend>
              <div className="flex flex-wrap gap-1.5">
                {DAYS.map((name, i) => {
                  const dow = i + 1;
                  const on = days.includes(dow);
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set("operating_days", on ? days.filter((d) => d !== dow) : [...days, dow].sort())}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                        on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-glass",
                      )}
                    >
                      {name.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Reservations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              {num("min_reservation_minutes", "Minimum length (min)")}
              {num("max_reservation_minutes", "Maximum length (min)")}
              {num("max_advance_days", "Book up to (days ahead)")}
            </div>
            <ToggleRow
              id="require_reservation_approval"
              label="Require Dean approval"
              hint="When on, new reservations stay pending until the administrator approves them."
              checked={v.require_reservation_approval}
              onChange={(c) => set("require_reservation_approval", c)}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Check-in and no-shows</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {num("early_checkin_minutes", "Early check-in (min)", "How early an instructor may occupy a room before their class or reservation.")}
              {num("grace_minutes", "Grace period (min)", "After this, an unclaimed class or reservation counts as a no-show.")}
            </div>
            <ToggleRow
              id="open_noshow_to_walkins"
              label="Open no-show rooms to walk-ins"
              hint="Other instructors may occupy a room once the grace period passes without check-in."
              checked={v.open_noshow_to_walkins}
              onChange={(c) => set("open_noshow_to_walkins", c)}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Accounts</CardTitle>
          </CardHeader>
          <CardContent>
            <FormField label="Student email domain" htmlFor="domain" hint="Only addresses at this domain may create student accounts.">
              <Input id="domain" value={v.student_email_domain} onChange={(e) => set("student_email_domain", e.target.value)} />
            </FormField>
          </CardContent>
        </Card>
        <FormError message={error} />
        <div className="flex justify-end">
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />} Save settings
          </Button>
        </div>
      </form>

      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle>Sample data</CardTitle>
          <CardDescription>
            {hasSample
              ? `The system currently contains ${sampleCounts.instructors} sample instructors and ${sampleCounts.schedules} sample schedules (marked "Sample"). Delete them before real use.`
              : "No sample data remains."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" disabled={!hasSample} onClick={() => (setConfirmText(""), setDelOpen(true))}>
            <Trash /> Delete sample data
          </Button>
        </CardContent>
      </Card>

      <Dialog open={delOpen} onOpenChange={setDelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete all sample data?</DialogTitle>
            <DialogDescription>
              This permanently removes every record marked as sample, including their schedules, reservations and occupancy history. Real records are kept. Type{" "}
              <strong>DELETE SAMPLE DATA</strong> to confirm.
            </DialogDescription>
          </DialogHeader>
          <Input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} aria-label="Confirmation text" autoComplete="off" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setDelOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={pending || confirmText !== "DELETE SAMPLE DATA"}
              onClick={() =>
                start(async () => {
                  const res = await deleteSampleData(confirmText);
                  if (!res.ok) return void toast.error(res.error);
                  toast.success(res.message);
                  setDelOpen(false);
                  router.refresh();
                })
              }
            >
              {pending && <Spinner />} Delete permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ToggleRow({ id, label, hint, checked, onChange }: { id: string; label: string; hint: string; checked: boolean; onChange: (c: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border bg-glass/40 p-3">
      <div>
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
