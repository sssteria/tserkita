"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, PencilSimple, Trash } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormError, FormField } from "@/components/common/form-field";
import { Spinner } from "@/components/common/spinner";
import { DAYS, dayName, fmtClock, toHHMM } from "@/lib/time";
import type { Consultation } from "@/components/directory/consultation-list";
import { deleteConsultation, saveConsultation } from "@/app/(app)/profile/actions";

type Draft = { id?: string; dayOfWeek: number; start: string; end: string; location: string; notes: string };

export function ConsultationManager({ instructorId, items }: { instructorId: string; items: Consultation[] }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      if (!draft) return;
      setError(null);
      const res = await saveConsultation({ ...draft, instructorId });
      if (!res.ok) return setError(res.error);
      toast.success(res.message);
      setDraft(null);
      router.refresh();
    });

  return (
    <div className="space-y-3">
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No consultation hours yet. Add when students can visit you.</p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {items.map((c) => (
            <li key={c.id} className="flex items-center gap-3 px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">
                  {dayName(c.day_of_week)} · {fmtClock(c.start_time)} – {fmtClock(c.end_time)}
                </p>
                {(c.location || c.notes) && (
                  <p className="truncate text-[13px] text-muted-foreground">{[c.location, c.notes].filter(Boolean).join(" · ")}</p>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Edit"
                onClick={() =>
                  setDraft({
                    id: c.id,
                    dayOfWeek: c.day_of_week,
                    start: toHHMM(c.start_time),
                    end: toHHMM(c.end_time),
                    location: c.location ?? "",
                    notes: c.notes ?? "",
                  })
                }
              >
                <PencilSimple />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Remove"
                disabled={pending}
                onClick={() =>
                  confirm("Remove this consultation slot?") &&
                  start(async () => {
                    const res = await deleteConsultation(c.id);
                    if (!res.ok) toast.error(res.error);
                    else router.refresh();
                  })
                }
              >
                <Trash />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Button variant="outline" size="sm" onClick={() => setDraft({ dayOfWeek: 1, start: "13:00", end: "15:00", location: "", notes: "" })}>
        <Plus /> Add consultation hours
      </Button>

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit consultation hours" : "Add consultation hours"}</DialogTitle>
          </DialogHeader>
          {draft && (
            <div className="grid gap-3">
              <FormField label="Day" htmlFor="c-day">
                <NativeSelect id="c-day" value={draft.dayOfWeek} onChange={(e) => setDraft({ ...draft, dayOfWeek: Number(e.target.value) })}>
                  {DAYS.map((d, i) => (
                    <option key={d} value={i + 1}>
                      {d}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="From" htmlFor="c-start">
                  <Input id="c-start" type="time" value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} />
                </FormField>
                <FormField label="To" htmlFor="c-end">
                  <Input id="c-end" type="time" value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} />
                </FormField>
              </div>
              <FormField label="Location (optional)" htmlFor="c-loc">
                <Input id="c-loc" value={draft.location} maxLength={120} placeholder="e.g. Faculty Room, IT Building" onChange={(e) => setDraft({ ...draft, location: e.target.value })} />
              </FormField>
              <FormField label="Notes (optional)" htmlFor="c-notes">
                <Textarea id="c-notes" value={draft.notes} maxLength={300} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
              </FormField>
              <FormError message={error} />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={pending}>
              {pending && <Spinner />} Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
