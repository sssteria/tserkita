export type RoomStatus = "available" | "occupied" | "reserved" | "scheduled" | "inactive";

export const STATUS_META: Record<
  RoomStatus,
  { label: string; dot: string; pill: string; ring: string; bar: string; description: string }
> = {
  available: {
    label: "Available",
    dot: "bg-available",
    pill: "bg-available/12 text-[#1f7d4c]",
    ring: "ring-available/25",
    bar: "bg-available",
    description: "Free to use now",
  },
  occupied: {
    label: "Occupied",
    dot: "bg-occupied",
    pill: "bg-occupied/12 text-[#b53a3a]",
    ring: "ring-occupied/25",
    bar: "bg-occupied",
    description: "An instructor is using the room",
  },
  reserved: {
    label: "Reserved",
    dot: "bg-reserved",
    pill: "bg-reserved/12 text-reserved",
    ring: "ring-reserved/25",
    bar: "bg-reserved",
    description: "Held by an approved reservation",
  },
  scheduled: {
    label: "Scheduled",
    dot: "bg-scheduled",
    pill: "bg-scheduled/14 text-[#8f5c17]",
    ring: "ring-scheduled/25",
    bar: "bg-scheduled",
    description: "Protected by an official class schedule",
  },
  inactive: {
    label: "Inactive",
    dot: "bg-inactive",
    pill: "bg-muted text-muted-foreground",
    ring: "ring-border",
    bar: "bg-inactive",
    description: "Not in use",
  },
};

export const asStatus = (s: string): RoomStatus => (s in STATUS_META ? (s as RoomStatus) : "available");

export const PURPOSES = [
  { value: "academic_class", label: "Academic class" },
  { value: "laboratory_activity", label: "Laboratory activity" },
  { value: "consultation", label: "Consultation" },
  { value: "faculty_meeting", label: "Faculty meeting" },
  { value: "academic_event", label: "Academic event" },
  { value: "other", label: "Other academic activity" },
] as const;

export const purposeLabel = (p: string) => PURPOSES.find((x) => x.value === p)?.label ?? p;
