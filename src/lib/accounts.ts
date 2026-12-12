import "server-only";
import { randomInt } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

/** Readable temporary password, e.g. "Tsk-7hQm-4xRa-p9Lw". */
export function tempPassword() {
  const block = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `Tsk-${block()}-${block()}-${block()}`;
}

export function requireAdminClient() {
  const client = createAdminClient();
  if (!client) {
    throw new Error(
      "Account creation is not configured. Add SUPABASE_SECRET_KEY to the server environment (see README).",
    );
  }
  return client;
}

export async function logAdminAction(actorId: string, action: string, entityType: string, entityId: string, details: object) {
  const client = createAdminClient();
  await client?.from("activity_logs").insert({ actor_id: actorId, action, entity_type: entityType, entity_id: entityId, details: details as never });
}
