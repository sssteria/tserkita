import { z } from "zod";
import { PURPOSES } from "@/lib/room-status";

const purposeValues = PURPOSES.map((p) => p.value) as [string, ...string[]];

export const reservationSchema = z
  .object({
    roomId: z.uuid("Choose a room."),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date."),
    start: z.string().regex(/^\d{2}:\d{2}$/, "Choose a start time."),
    end: z.string().regex(/^\d{2}:\d{2}$/, "Choose an end time."),
    purpose: z.enum(purposeValues, "Choose a purpose."),
    notes: z.string().trim().max(500, "Keep notes under 500 characters.").optional(),
    instructorId: z.uuid().optional().or(z.literal("")),
  })
  .refine((v) => v.end > v.start, { path: ["end"], message: "End time must be after the start time." });

export type ReservationInput = z.input<typeof reservationSchema>;

