import type { Role } from "@/lib/auth";

export type NavKey =
  | "rooms"
  | "reservations"
  | "schedule"
  | "directory"
  | "history"
  | "profile"
  | "admin"
  | "admin-rooms"
  | "admin-instructors"
  | "admin-students"
  | "admin-academics"
  | "admin-schedules"
  | "admin-occupancy"
  | "admin-logs"
  | "admin-settings";

export type NavItem = { key: NavKey; href: string; label: string; short?: string; primary?: boolean };
export type NavGroup = { label?: string; items: NavItem[] };

export function navFor(role: Role): NavGroup[] {
  const rooms: NavItem = { key: "rooms", href: "/", label: "Room monitor", short: "Rooms", primary: true };
  const directory: NavItem = { key: "directory", href: "/directory", label: "Instructor directory", short: "Directory", primary: true };

  if (role === "student") return [{ items: [rooms, directory] }];

  if (role === "instructor") {
    return [
      {
        items: [
          rooms,
          { key: "reservations", href: "/reservations", label: "Reservations", short: "Reserve", primary: true },
          { key: "schedule", href: "/schedule", label: "My schedule", short: "Schedule", primary: true },
          { key: "history", href: "/history", label: "Occupancy history" },
          directory,
          { key: "profile", href: "/profile", label: "Profile & consultation", short: "Profile" },
        ],
      },
    ];
  }

  return [
    {
      items: [
        rooms,
        { key: "admin", href: "/admin", label: "Overview", short: "Overview", primary: true },
        { key: "reservations", href: "/reservations", label: "Reservations", short: "Requests", primary: true },
        directory,
      ],
    },
    {
      label: "Manage",
      items: [
        { key: "admin-rooms", href: "/admin/rooms", label: "Rooms" },
        { key: "admin-schedules", href: "/admin/schedules", label: "Class schedules" },
        { key: "admin-academics", href: "/admin/academics", label: "Courses & terms" },
        { key: "admin-instructors", href: "/admin/instructors", label: "Instructors" },
        { key: "admin-students", href: "/admin/students", label: "Students" },
      ],
    },
    {
      label: "Records",
      items: [
        { key: "admin-occupancy", href: "/admin/occupancy", label: "Occupancy records" },
        { key: "admin-logs", href: "/admin/logs", label: "Activity log" },
        { key: "admin-settings", href: "/admin/settings", label: "Settings" },
      ],
    },
  ];
}
