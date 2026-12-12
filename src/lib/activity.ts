import "server-only";
import { createClient } from "@/lib/supabase/server";

const ACTION_LABELS: Record<string, string> = {
  "auth.sign_in": "Signed in",
  "room.occupy": "Occupied a room",
  "room.release": "Released a room",
  "room.force_release": "Force-released a room",
  "room.extend": "Extended a session",
  "reservation.create": "Created a reservation",
  "reservation.cancel": "Cancelled a reservation",
  "reservation.approve": "Approved a reservation",
  "reservation.reject": "Rejected a reservation",
  "schedule.release_occurrence": "Released a class meeting",
  "schedule.revoke_release": "Undid a class release",
  "admin.delete_sample_data": "Deleted sample data",
  "account.promote_admin": "Promoted an administrator",
  "account.create_login": "Created a login account",
  "account.reset_password": "Reset a user's password",
};

export function describeAction(action: string, details: Record<string, unknown>) {
  const base = ACTION_LABELS[action];
  const room = typeof details.room_name === "string" ? details.room_name : null;
  if (base) return room ? `${base} · ${room}` : base;
  // Generic row audit entries look like "rooms.update", "academic_schedules.insert", ...
  const [table, op] = action.split(".");
  const verb = { insert: "Added", update: "Updated", delete: "Deleted" }[op ?? ""] ?? op;
  const thing = (table ?? "").replace(/_/g, " ").replace(/s$/, "");
  const row = (details.after ?? details.row ?? details.before) as Record<string, unknown> | undefined;
  const name = row?.name ?? row?.full_name ?? row?.code ?? row?.label;
  return `${verb ?? "Changed"} ${thing}${typeof name === "string" ? ` · ${name}` : ""}`;
}

export async function getActivity(opts: { limit?: number; action?: string; before?: string } = {}) {
  const supabase = await createClient();
  let q = supabase
    .from("activity_logs")
    .select("id, action, entity_type, entity_id, details, created_at, profiles(full_name, role)")
    .order("created_at", { ascending: false })
    .limit(opts.limit ?? 50);
  if (opts.action) q = q.like("action", `${opts.action}%`);
  if (opts.before) q = q.lt("created_at", opts.before);
  return q;
}
