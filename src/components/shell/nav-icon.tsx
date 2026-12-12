import {
  AddressBook,
  Buildings,
  CalendarCheck,
  CalendarDots,
  ChalkboardTeacher,
  ClockCounterClockwise,
  Gauge,
  GearSix,
  BookOpenText,
  ListMagnifyingGlass,
  SquaresFour,
  Student,
  UserCircle,
  Timer,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import type { NavKey } from "./nav-config";

export const NAV_ICONS: Record<NavKey, Icon> = {
  rooms: SquaresFour,
  reservations: CalendarCheck,
  schedule: CalendarDots,
  directory: AddressBook,
  history: ClockCounterClockwise,
  profile: UserCircle,
  admin: Gauge,
  "admin-rooms": Buildings,
  "admin-instructors": ChalkboardTeacher,
  "admin-students": Student,
  "admin-academics": BookOpenText,
  "admin-schedules": CalendarDots,
  "admin-occupancy": Timer,
  "admin-logs": ListMagnifyingGlass,
  "admin-settings": GearSix,
};
