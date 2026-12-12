import { z } from "zod";

const time = z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM.");
const minutes = (min: number, max: number) => z.coerce.number().int().min(min).max(max);

export const settingsSchema = z
  .object({
    open_time: time,
    close_time: time,
    operating_days: z.array(z.number().int().min(1).max(7)).min(1, "Pick at least one operating day."),
    grace_minutes: minutes(0, 120),
    early_checkin_minutes: minutes(0, 120),
    open_noshow_to_walkins: z.boolean(),
    require_reservation_approval: z.boolean(),
    max_advance_days: minutes(1, 365),
    min_reservation_minutes: minutes(5, 720),
    max_reservation_minutes: minutes(5, 720),
    student_email_domain: z
      .string()
      .trim()
      .regex(/^[a-z0-9.-]+\.[a-z]{2,}$/i, "Enter a domain like dorsu.edu.ph."),
  })
  .refine((d) => d.open_time < d.close_time, { message: "Closing time must be after opening time.", path: ["close_time"] })
  .refine((d) => d.min_reservation_minutes <= d.max_reservation_minutes, {
    message: "Minimum length cannot exceed maximum length.",
    path: ["max_reservation_minutes"],
  });

export type SettingsInput = z.input<typeof settingsSchema>;
