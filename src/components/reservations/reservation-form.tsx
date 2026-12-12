"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr";
import { createClient } from "@/lib/supabase/client";
import { reservationSchema, type ReservationInput } from "@/lib/validation/reservation";
import { createReservation } from "@/app/(app)/reservations/actions";
import { PURPOSES } from "@/lib/room-status";
import { addDays, dayName, fmtClock, isoDow, todayLocal } from "@/lib/time";
import type { RoomDayRow } from "@/lib/database.types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { FormError, FormField } from "@/components/common/form-field";
import { Spinner } from "@/components/common/spinner";
import { Skeleton } from "@/components/ui/skeleton";
import { DayTimeline } from "@/components/rooms/day-timeline";

type Settings = {
  open_time: string;
  close_time: string;
  operating_days: number[];
  max_advance_days: number;
  min_reservation_minutes: number;
  max_reservation_minutes: number;
  require_reservation_approval: boolean;
};

export function ReservationForm({
  rooms,
  instructors,
  settings,
  defaultRoomId,
}: {
  rooms: { id: string; name: string; floor: string }[];
  /** Only passed for the administrator (reserve on behalf of an instructor). */
  instructors?: { id: string; full_name: string }[];
  settings: Settings;
  defaultRoomId?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const today = todayLocal();
  const form = useForm<ReservationInput>({
    resolver: zodResolver(reservationSchema),
    defaultValues: {
      roomId: defaultRoomId ?? "",
      date: today,
      start: "",
      end: "",
      purpose: "" as never,
      notes: "",
      instructorId: "",
    },
  });
  const [roomId, date] = useWatch({ control: form.control, name: ["roomId", "date"] });

  const dayKey = roomId && date ? `${roomId}|${date}` : null;
  const [fetched, setFetched] = useState<{ key: string; rows: RoomDayRow[] } | null>(null);
  useEffect(() => {
    if (!roomId || !date) return;
    const key = `${roomId}|${date}`;
    let cancelled = false;
    createClient()
      .rpc("get_room_day", { p_room: roomId, p_date: date })
      .then(({ data }) => {
        if (!cancelled)
          setFetched({ key, rows: (data ?? []).filter((d) => d.kind !== "released" && d.status !== "ended" && d.status !== "force_ended") });
      });
    return () => {
      cancelled = true;
    };
  }, [roomId, date]);
  const day = dayKey && fetched?.key === dayKey ? fetched.rows : null;
  const dayLoading = !!dayKey && fetched?.key !== dayKey;

  async function onSubmit(values: ReservationInput) {
    setError(null);
    if (instructors && !values.instructorId) {
      form.setError("instructorId", { message: "Choose the instructor." });
      return;
    }
    const res = await createReservation(values);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    toast.success(res.message);
    router.push("/reservations");
    router.refresh();
  }

  const closedDay = date && !settings.operating_days.includes(isoDow(date));
  const { errors, isSubmitting } = form.formState;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <Card className="p-5">
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4" noValidate>
          <FormError message={error} />
          {instructors && (
            <FormField label="Instructor" htmlFor="instructorId" error={errors.instructorId?.message}>
              <NativeSelect id="instructorId" {...form.register("instructorId")}>
                <option value="">Choose instructor</option>
                {instructors.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.full_name}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          )}
          <FormField label="Classroom" htmlFor="roomId" error={errors.roomId?.message}>
            <NativeSelect id="roomId" {...form.register("roomId")} aria-invalid={!!errors.roomId}>
              <option value="">Choose a room</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} · {r.floor}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            label="Date"
            htmlFor="date"
            error={errors.date?.message ?? (closedDay ? "The IT Building is closed on this day." : undefined)}
            hint={`Up to ${settings.max_advance_days} days ahead.`}
          >
            <Input id="date" type="date" min={today} max={addDays(today, settings.max_advance_days)} {...form.register("date")} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Start time" htmlFor="start" error={errors.start?.message}>
              <Input id="start" type="time" step={300} {...form.register("start")} aria-invalid={!!errors.start} />
            </FormField>
            <FormField label="End time" htmlFor="end" error={errors.end?.message}>
              <Input id="end" type="time" step={300} {...form.register("end")} aria-invalid={!!errors.end} />
            </FormField>
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">
            Open {fmtClock(settings.open_time)} – {fmtClock(settings.close_time)}. Reservations run{" "}
            {settings.min_reservation_minutes} min to {settings.max_reservation_minutes / 60} hrs.
          </p>
          <FormField label="Purpose" htmlFor="purpose" error={errors.purpose?.message}>
            <NativeSelect id="purpose" {...form.register("purpose")} aria-invalid={!!errors.purpose}>
              <option value="">Choose a purpose</option>
              {PURPOSES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Additional notes (optional)" htmlFor="notes" error={errors.notes?.message}>
            <Textarea id="notes" maxLength={500} placeholder="e.g. Make-up class for BSIT 2A" {...form.register("notes")} />
          </FormField>
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !!closedDay}>
              {isSubmitting && <Spinner />}
              {settings.require_reservation_approval ? "Submit request" : "Reserve room"}
            </Button>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CheckCircle className="size-3.5 text-available" />
            {settings.require_reservation_approval
              ? "Requests are reviewed by the Dean's office."
              : "Confirmed right away if there are no conflicts."}
          </p>
        </form>
      </Card>

      <section className="space-y-3">
        <div>
          <h2 className="font-semibold">Room availability</h2>
          <p className="text-sm text-muted-foreground">
            {roomId && date
              ? `${rooms.find((r) => r.id === roomId)?.name} on ${dayName(isoDow(date))}, ${date}`
              : "Pick a room and date to see existing classes and bookings."}
          </p>
        </div>
        {dayLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        ) : day ? (
          <DayTimeline items={day} />
        ) : null}
      </section>
    </div>
  );
}
