import { z } from "zod";

export const consultationSchema = z
  .object({
    id: z.uuid().optional(),
    instructorId: z.uuid(),
    dayOfWeek: z.coerce.number().int().min(1).max(7),
    start: z.string().regex(/^\d{2}:\d{2}$/, "Choose a start time."),
    end: z.string().regex(/^\d{2}:\d{2}$/, "Choose an end time."),
    location: z.string().trim().max(120).optional(),
    notes: z.string().trim().max(300, "Keep notes under 300 characters.").optional(),
  })
  .refine((v) => v.end > v.start, { path: ["end"], message: "End time must be after the start time." });

export type ConsultationInput = z.input<typeof consultationSchema>;
