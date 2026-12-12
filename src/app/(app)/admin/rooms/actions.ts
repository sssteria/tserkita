"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { assertAdmin } from "@/lib/admin";
import { fail, ok, type ActionResult } from "@/lib/actions";

const roomSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Enter a room name.").max(60),
  code: z.string().trim().max(20).optional(),
  floorId: z.uuid("Choose a floor."),
  sortOrder: z.coerce.number().int().min(0).max(999),
});

export async function saveRoom(input: z.input<typeof roomSchema>): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (e) {
    return fail(e);
  }
  const parsed = roomSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  const v = parsed.data;
  const supabase = await createClient();
  const row = { name: v.name, code: v.code || null, floor_id: v.floorId, sort_order: v.sortOrder };
  const { error } = v.id ? await supabase.from("rooms").update(row).eq("id", v.id) : await supabase.from("rooms").insert(row);
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return ok(undefined, v.id ? "Room updated." : "Room added.");
}

export async function setRoomActive(id: string, active: boolean): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (e) {
    return fail(e);
  }
  if (!z.uuid().safeParse(id).success) return fail("Invalid room.");
  const supabase = await createClient();
  const { error } = await supabase.from("rooms").update({ is_active: active }).eq("id", id);
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return ok(undefined, active ? "Room activated." : "Room deactivated.");
}
