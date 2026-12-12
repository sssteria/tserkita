"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/actions";

const uuid = z.uuid();
const iso = z.iso.datetime({ offset: true });

export async function occupyRoom(roomId: string, expectedEnd: string): Promise<ActionResult<string>> {
  const parsed = z.object({ roomId: uuid, expectedEnd: iso }).safeParse({ roomId, expectedEnd });
  if (!parsed.success) return fail("Please choose a valid end time.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("occupy_room", { p_room: roomId, p_expected_end: expectedEnd });
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return ok(data, "Room marked as occupied.");
}

export async function releaseRoom(occupancyId: string, reason?: string): Promise<ActionResult> {
  if (!uuid.safeParse(occupancyId).success) return fail("Invalid session.");
  const cleanReason = reason?.trim().slice(0, 300) || undefined;
  const supabase = await createClient();
  const { error } = await supabase.rpc("release_room", { p_occupancy: occupancyId, p_reason: cleanReason });
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return ok(undefined, "Room released.");
}

export async function extendOccupancy(occupancyId: string, newEnd: string): Promise<ActionResult> {
  const parsed = z.object({ occupancyId: uuid, newEnd: iso }).safeParse({ occupancyId, newEnd });
  if (!parsed.success) return fail("Please choose a valid time.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("extend_occupancy", { p_occupancy: occupancyId, p_new_end: newEnd });
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return ok(undefined, "Session extended.");
}
