// All times are shown in the institution's timezone, regardless of the viewer's device.
export const APP_TZ = "Asia/Manila";

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export const DAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
/** ISO day of week (1 = Monday ... 7 = Sunday) to a name. */
export const dayName = (isoDow: number) => DAYS[isoDow - 1] ?? "";
export const dayShort = (isoDow: number) => DAYS_SHORT[isoDow - 1] ?? "";

const timeFmt = new Intl.DateTimeFormat("en-US", { timeZone: APP_TZ, hour: "numeric", minute: "2-digit" });
const dateFmt = new Intl.DateTimeFormat("en-US", { timeZone: APP_TZ, weekday: "short", month: "short", day: "numeric" });
const longDateFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: APP_TZ,
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});
const partsFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export const fmtTime = (iso: string | Date | null | undefined) => (iso ? timeFmt.format(new Date(iso)) : "");
export const fmtDate = (iso: string | Date | null | undefined) => (iso ? dateFmt.format(new Date(iso)) : "");
export const fmtLongDate = (iso: string | Date) => longDateFmt.format(new Date(iso));
export const fmtDateTime = (iso: string | null | undefined) => (iso ? `${fmtDate(iso)}, ${fmtTime(iso)}` : "");
export const fmtRange = (a: string, b: string) => `${fmtTime(a)} – ${fmtTime(b)}`;

/** "08:30:00" → "8:30 AM" */
export function fmtClock(t: string | null | undefined) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suffix}`;
}

function zonedParts(d: Date) {
  const p = Object.fromEntries(partsFmt.formatToParts(d).map((x) => [x.type, x.value]));
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    time: `${p.hour}:${p.minute}`,
    utcGuess: Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second),
  };
}

/** Today's date (YYYY-MM-DD) in the app timezone. */
export const todayLocal = (now = new Date()) => zonedParts(now).date;
/** Current time (HH:MM) in the app timezone. */
export const nowLocalTime = (now = new Date()) => zonedParts(now).time;
/** Date (YYYY-MM-DD) of an instant in the app timezone. */
export const localDateOf = (iso: string | Date) => zonedParts(new Date(iso)).date;
export const localTimeOf = (iso: string | Date) => zonedParts(new Date(iso)).time;

/** Converts a wall-clock date + time in the app timezone to an ISO UTC string. */
export function zonedToIso(date: string, time: string) {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const asUtc = Date.UTC(y, mo - 1, d, h, mi);
  const offset = zonedParts(new Date(asUtc)).utcGuess - asUtc;
  return new Date(asUtc - offset).toISOString();
}

export function addDays(date: string, n: number) {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/** ISO weekday (1–7) of a YYYY-MM-DD date. */
export function isoDow(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const js = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return js === 0 ? 7 : js;
}

/** "1h 20m" style duration between two instants. */
export function fmtDuration(fromIso: string, to: Date | string = new Date()) {
  const mins = Math.max(0, Math.round((new Date(to).getTime() - new Date(fromIso).getTime()) / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export const toHHMM = (t: string) => t.slice(0, 5);
