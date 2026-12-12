"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { PencilSimple, Plus, Trash } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormError, FormField } from "@/components/common/form-field";
import { Spinner } from "@/components/common/spinner";
import { DAYS, dayShort, fmtClock, toHHMM } from "@/lib/time";
import type { ScheduleItem } from "@/lib/queries";
import { deleteSchedule, saveSchedule } from "@/app/(app)/admin/schedules/actions";

type Opt = { id: string; label: string };
type Draft = { id?: string; instructorId: string; courseId: string; sectionId: string; roomId: string; dayOfWeek: number; start: string; end: string };

export function ScheduleManager({
  semesterId,
  semesters,
  items,
  instructors,
  courses,
  sections,
  rooms,
}: {
  semesterId: string;
  semesters: Opt[];
  items: (ScheduleItem & { course_id: string; section_id: string })[];
  instructors: Opt[];
  courses: Opt[];
  sections: Opt[];
  rooms: Opt[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [fInstructor, setFInstructor] = useState("");
  const [fRoom, setFRoom] = useState("");
  const [fDay, setFDay] = useState("");

  const list = items.filter(
    (i) => (!fInstructor || i.instructor?.id === fInstructor) && (!fRoom || i.room?.id === fRoom) && (!fDay || i.day_of_week === Number(fDay)),
  );

  const save = () =>
    start(async () => {
      if (!draft) return;
      setError(null);
      const res = await saveSchedule({ ...draft, semesterId });
      if (!res.ok) return setError(res.error);
      toast.success(res.message);
      setDraft(null);
      router.refresh();
    });

  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setDraft((d) => (d ? { ...d, [k]: k === "dayOfWeek" ? Number(e.target.value) : e.target.value } : d));

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-4">
        <NativeSelect
          aria-label="Semester"
          value={semesterId}
          onChange={(e) => {
            const p = new URLSearchParams(sp);
            p.set("semester", e.target.value);
            router.push(`${pathname}?${p}`);
          }}
        >
          {semesters.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect aria-label="Filter by instructor" value={fInstructor} onChange={(e) => setFInstructor(e.target.value)}>
          <option value="">All instructors</option>
          {instructors.map((i) => (
            <option key={i.id} value={i.id}>
              {i.label}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect aria-label="Filter by room" value={fRoom} onChange={(e) => setFRoom(e.target.value)}>
          <option value="">All rooms</option>
          {rooms.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect aria-label="Filter by day" value={fDay} onChange={(e) => setFDay(e.target.value)}>
          <option value="">All days</option>
          {DAYS.map((d, i) => (
            <option key={d} value={i + 1}>
              {d}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">{list.length} classes</p>
        <Button
          onClick={() => {
            setError(null);
            setDraft({ instructorId: "", courseId: "", sectionId: "", roomId: "", dayOfWeek: 1, start: "08:00", end: "09:30" });
          }}
        >
          <Plus /> Add class
        </Button>
      </div>

      <div className="rounded-xl border bg-card shadow-[var(--shadow-soft)]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Day</TableHead>
              <TableHead>Time</TableHead>
              <TableHead>Course · Section</TableHead>
              <TableHead>Instructor</TableHead>
              <TableHead>Room</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  No classes match.
                </TableCell>
              </TableRow>
            )}
            {list.map((i) => (
              <TableRow key={i.id}>
                <TableCell className="font-medium">{dayShort(i.day_of_week)}</TableCell>
                <TableCell className="font-mono text-[13px] whitespace-nowrap">
                  {fmtClock(i.start_time)} – {fmtClock(i.end_time)}
                </TableCell>
                <TableCell>
                  {i.course?.code} · {i.section?.name}
                  {i.is_sample && (
                    <Badge variant="muted" className="ml-2">
                      Sample
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="whitespace-nowrap">{i.instructor?.full_name}</TableCell>
                <TableCell className="whitespace-nowrap">{i.room?.name}</TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Edit class"
                    onClick={() => {
                      setError(null);
                      setDraft({
                        id: i.id,
                        instructorId: i.instructor?.id ?? "",
                        courseId: i.course_id,
                        sectionId: i.section_id,
                        roomId: i.room?.id ?? "",
                        dayOfWeek: i.day_of_week,
                        start: toHHMM(i.start_time),
                        end: toHHMM(i.end_time),
                      });
                    }}
                  >
                    <PencilSimple />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Delete class"
                    onClick={() =>
                      confirm(`Remove ${i.course?.code} · ${i.section?.name} (${dayShort(i.day_of_week)}) from the schedule?`) &&
                      start(async () => {
                        const res = await deleteSchedule(i.id);
                        if (!res.ok) toast.error(res.error);
                        else {
                          toast.success(res.message);
                          router.refresh();
                        }
                      })
                    }
                  >
                    <Trash />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit class" : "Add class to schedule"}</DialogTitle>
            <DialogDescription>Overlapping classes for the same room, instructor, or section are blocked automatically.</DialogDescription>
          </DialogHeader>
          {draft && (
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Instructor" htmlFor="s-ins" className="sm:col-span-2">
                <NativeSelect id="s-ins" value={draft.instructorId} onChange={set("instructorId")}>
                  <option value="">Choose instructor</option>
                  {instructors.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label="Course" htmlFor="s-course">
                <NativeSelect id="s-course" value={draft.courseId} onChange={set("courseId")}>
                  <option value="">Choose course</option>
                  {courses.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label="Section" htmlFor="s-sec">
                <NativeSelect id="s-sec" value={draft.sectionId} onChange={set("sectionId")}>
                  <option value="">Choose section</option>
                  {sections.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label="Room" htmlFor="s-room">
                <NativeSelect id="s-room" value={draft.roomId} onChange={set("roomId")}>
                  <option value="">Choose room</option>
                  {rooms.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label="Day" htmlFor="s-day">
                <NativeSelect id="s-day" value={draft.dayOfWeek} onChange={set("dayOfWeek")}>
                  {DAYS.map((d, i) => (
                    <option key={d} value={i + 1}>
                      {d}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label="Start time" htmlFor="s-start">
                <Input id="s-start" type="time" value={draft.start} onChange={set("start")} />
              </FormField>
              <FormField label="End time" htmlFor="s-end">
                <Input id="s-end" type="time" value={draft.end} onChange={set("end")} />
              </FormField>
              <div className="sm:col-span-2">
                <FormError message={error} />
              </div>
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
