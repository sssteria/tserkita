"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { zonedToIso } from "@/lib/time";
import { reservationSchema, type ReservationInput } from "@/lib/validation/reservation";

export async function createReservation(input: ReservationInput): Promise<ActionResult<{ status: string }>> {
  const parsed = reservationSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  const v = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_reservation", {
    p_room: v.roomId,
    p_starts: zonedToIso(v.date, v.start),
    p_ends: zonedToIso(v.date, v.end),
    p_purpose: v.purpose as never,
    p_notes: v.notes || undefined,
    p_instructor: v.instructorId || undefined,
  });
  if (error) return fail(error);
  revalidatePath("/", "layout");
  const status = (data as { status?: string } | null)?.status ?? "approved";
  return ok({ status }, status === "pending" ? "Request sent for approval." : "Reservation confirmed.");
}

export async function cancelReservation(id: string, reason?: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) return fail("Invalid reservation.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_reservation", {
    p_reservation: id,
    p_reason: reason?.trim().slice(0, 300) || undefined,
  });
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return ok(undefined, "Reservation cancelled.");
}

export async function decideReservation(id: string, approve: boolean, reason?: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) return fail("Invalid reservation.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("decide_reservation", {
    p_reservation: id,
    p_approve: approve,
    p_reason: reason?.trim().slice(0, 300) || undefined,
  });
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return ok(undefined, approve ? "Reservation approved." : "Reservation rejected.");
}
