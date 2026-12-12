import "server-only";
import { errorMessage } from "@/lib/utils";

export type ActionResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

export const ok = <T,>(data?: T, message?: string): ActionResult<T> => ({ ok: true, data, message });
export const fail = (error: unknown): ActionResult<never> => ({ ok: false, error: errorMessage(error) });
