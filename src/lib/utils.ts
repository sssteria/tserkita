import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((p) => p && !p.endsWith("."))
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/** Turns a Postgres/Supabase error into a message safe to show users. */
export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again.") {
  if (!error) return fallback;
  if (typeof error === "string") return error;
  const e = error as { message?: string; code?: string };
  if (e.code === "23P01") return "This conflicts with an existing booking or schedule for that time.";
  if (e.code === "23505") return "That value is already in use. Please choose a different one.";
  if (e.code === "23503") return "This record is still in use elsewhere, so it can't be removed.";
  if (e.code === "42501") return "You don't have permission to do that.";
  return e.message || fallback;
}
