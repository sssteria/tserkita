// Generated from the `tserkita` Supabase project (public schema).
// Regenerate with: npx supabase gen types typescript --project-id hdokfvwatkznnugujclt > src/lib/database.types.ts
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Rel = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

type Table<Row, Required extends keyof Row, R extends Rel[] = []> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Row>;
  Update: Partial<Row>;
  Relationships: R;
};

type UserRole = "student" | "instructor" | "admin";
type OccupancyStatus = "active" | "ended" | "force_ended";
type ReleaseStatus = "released" | "revoked";
type ReservationPurpose =
  | "academic_class"
  | "laboratory_activity"
  | "consultation"
  | "faculty_meeting"
  | "academic_event"
  | "other";
type ReservationStatus = "pending" | "approved" | "rejected" | "cancelled" | "completed";
type SemesterTerm = "first" | "second" | "summer";

type Stamps = { created_at: string; updated_at: string };

export type Database = {
  __InternalSupabase: { PostgrestVersion: "17.1" };
  public: {
    Tables: {
      academic_schedules: Table<
        {
          id: string;
          semester_id: string;
          instructor_id: string;
          course_id: string;
          section_id: string;
          room_id: string;
          day_of_week: number;
          start_time: string;
          end_time: string;
          slot: unknown;
          is_sample: boolean;
        } & Stamps,
        "semester_id" | "instructor_id" | "course_id" | "section_id" | "room_id" | "day_of_week" | "start_time" | "end_time",
        [
          { foreignKeyName: "academic_schedules_course_id_fkey"; columns: ["course_id"]; isOneToOne: false; referencedRelation: "courses"; referencedColumns: ["id"] },
          { foreignKeyName: "academic_schedules_instructor_id_fkey"; columns: ["instructor_id"]; isOneToOne: false; referencedRelation: "instructors"; referencedColumns: ["id"] },
          { foreignKeyName: "academic_schedules_room_id_fkey"; columns: ["room_id"]; isOneToOne: false; referencedRelation: "rooms"; referencedColumns: ["id"] },
          { foreignKeyName: "academic_schedules_section_id_fkey"; columns: ["section_id"]; isOneToOne: false; referencedRelation: "sections"; referencedColumns: ["id"] },
          { foreignKeyName: "academic_schedules_semester_id_fkey"; columns: ["semester_id"]; isOneToOne: false; referencedRelation: "semesters"; referencedColumns: ["id"] },
        ]
      >;
      academic_years: Table<{ id: string; label: string; is_sample: boolean } & Stamps, "label">;
      activity_logs: Table<
        {
          id: number;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          details: Json;
          created_at: string;
        },
        "action" | "entity_type",
        [{ foreignKeyName: "activity_logs_actor_id_fkey"; columns: ["actor_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] }]
      >;
      buildings: Table<{ id: string; name: string } & Stamps, "name">;
      consultation_hours: Table<
        {
          id: string;
          instructor_id: string;
          day_of_week: number;
          start_time: string;
          end_time: string;
          location: string | null;
          notes: string | null;
        } & Stamps,
        "instructor_id" | "day_of_week" | "start_time" | "end_time",
        [{ foreignKeyName: "consultation_hours_instructor_id_fkey"; columns: ["instructor_id"]; isOneToOne: false; referencedRelation: "instructors"; referencedColumns: ["id"] }]
      >;
      courses: Table<
        { id: string; code: string; title: string; program_id: string | null; is_sample: boolean } & Stamps,
        "code" | "title",
        [{ foreignKeyName: "courses_program_id_fkey"; columns: ["program_id"]; isOneToOne: false; referencedRelation: "programs"; referencedColumns: ["id"] }]
      >;
      departments: Table<{ id: string; name: string } & Stamps, "name">;
      floors: Table<
        { id: string; building_id: string; level: number; name: string } & Stamps,
        "building_id" | "level" | "name",
        [{ foreignKeyName: "floors_building_id_fkey"; columns: ["building_id"]; isOneToOne: false; referencedRelation: "buildings"; referencedColumns: ["id"] }]
      >;
      instructor_courses: Table<
        { instructor_id: string; course_id: string },
        "instructor_id" | "course_id",
        [
          { foreignKeyName: "instructor_courses_course_id_fkey"; columns: ["course_id"]; isOneToOne: false; referencedRelation: "courses"; referencedColumns: ["id"] },
          { foreignKeyName: "instructor_courses_instructor_id_fkey"; columns: ["instructor_id"]; isOneToOne: false; referencedRelation: "instructors"; referencedColumns: ["id"] },
        ]
      >;
      instructors: Table<
        {
          id: string;
          profile_id: string | null;
          full_name: string;
          email: string;
          program_id: string | null;
          specialization: string | null;
          photo_url: string | null;
          is_active: boolean;
          is_sample: boolean;
        } & Stamps,
        "full_name" | "email",
        [
          { foreignKeyName: "instructors_profile_id_fkey"; columns: ["profile_id"]; isOneToOne: true; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "instructors_program_id_fkey"; columns: ["program_id"]; isOneToOne: false; referencedRelation: "programs"; referencedColumns: ["id"] },
        ]
      >;
      notifications: Table<
        {
          id: string;
          user_id: string;
          title: string;
          body: string | null;
          link: string | null;
          dedupe_key: string | null;
          read_at: string | null;
          created_at: string;
        },
        "user_id" | "title",
        [{ foreignKeyName: "notifications_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] }]
      >;
      profiles: Table<
        { id: string; role: UserRole; full_name: string; email: string; is_active: boolean } & Stamps,
        "id" | "full_name" | "email"
      >;
      programs: Table<
        { id: string; code: string; name: string; department_id: string | null } & Stamps,
        "code" | "name",
        [{ foreignKeyName: "programs_department_id_fkey"; columns: ["department_id"]; isOneToOne: false; referencedRelation: "departments"; referencedColumns: ["id"] }]
      >;
      room_occupancy: Table<
        {
          id: string;
          room_id: string;
          instructor_id: string;
          started_at: string;
          expected_end_at: string;
          ended_at: string | null;
          status: OccupancyStatus;
          check_in_method: string;
          schedule_id: string | null;
          reservation_id: string | null;
          ended_by: string | null;
          end_reason: string | null;
          created_at: string;
        },
        "room_id" | "instructor_id" | "expected_end_at",
        [
          { foreignKeyName: "room_occupancy_instructor_id_fkey"; columns: ["instructor_id"]; isOneToOne: false; referencedRelation: "instructors"; referencedColumns: ["id"] },
          { foreignKeyName: "room_occupancy_room_id_fkey"; columns: ["room_id"]; isOneToOne: false; referencedRelation: "rooms"; referencedColumns: ["id"] },
          { foreignKeyName: "room_occupancy_schedule_id_fkey"; columns: ["schedule_id"]; isOneToOne: false; referencedRelation: "academic_schedules"; referencedColumns: ["id"] },
          { foreignKeyName: "room_occupancy_reservation_id_fkey"; columns: ["reservation_id"]; isOneToOne: false; referencedRelation: "room_reservations"; referencedColumns: ["id"] },
        ]
      >;
      room_reservations: Table<
        {
          id: string;
          room_id: string;
          instructor_id: string;
          starts_at: string;
          ends_at: string;
          period: unknown;
          purpose: ReservationPurpose;
          notes: string | null;
          status: ReservationStatus;
          created_by: string | null;
          decided_by: string | null;
          decided_at: string | null;
          decision_reason: string | null;
          cancelled_by: string | null;
          cancelled_at: string | null;
        } & Stamps,
        "room_id" | "instructor_id" | "starts_at" | "ends_at" | "purpose",
        [
          { foreignKeyName: "room_reservations_instructor_id_fkey"; columns: ["instructor_id"]; isOneToOne: false; referencedRelation: "instructors"; referencedColumns: ["id"] },
          { foreignKeyName: "room_reservations_room_id_fkey"; columns: ["room_id"]; isOneToOne: false; referencedRelation: "rooms"; referencedColumns: ["id"] },
        ]
      >;
      rooms: Table<
        { id: string; floor_id: string; name: string; code: string | null; sort_order: number; is_active: boolean } & Stamps,
        "floor_id" | "name",
        [{ foreignKeyName: "rooms_floor_id_fkey"; columns: ["floor_id"]; isOneToOne: false; referencedRelation: "floors"; referencedColumns: ["id"] }]
      >;
      schedule_releases: Table<
        {
          id: string;
          schedule_id: string;
          occurrence_date: string;
          room_id: string;
          instructor_id: string;
          starts_at: string;
          ends_at: string;
          status: ReleaseStatus;
          released_by: string | null;
          released_at: string;
          revoked_at: string | null;
          created_at: string;
        },
        "schedule_id" | "occurrence_date" | "room_id" | "instructor_id" | "starts_at" | "ends_at",
        [
          { foreignKeyName: "schedule_releases_schedule_id_fkey"; columns: ["schedule_id"]; isOneToOne: false; referencedRelation: "academic_schedules"; referencedColumns: ["id"] },
          { foreignKeyName: "schedule_releases_room_id_fkey"; columns: ["room_id"]; isOneToOne: false; referencedRelation: "rooms"; referencedColumns: ["id"] },
        ]
      >;
      sections: Table<
        { id: string; name: string; program_id: string | null; year_level: number | null; is_sample: boolean } & Stamps,
        "name",
        [{ foreignKeyName: "sections_program_id_fkey"; columns: ["program_id"]; isOneToOne: false; referencedRelation: "programs"; referencedColumns: ["id"] }]
      >;
      semesters: Table<
        {
          id: string;
          academic_year_id: string;
          term: SemesterTerm;
          start_date: string;
          end_date: string;
          is_current: boolean;
          is_sample: boolean;
        } & Stamps,
        "academic_year_id" | "term" | "start_date" | "end_date",
        [{ foreignKeyName: "semesters_academic_year_id_fkey"; columns: ["academic_year_id"]; isOneToOne: false; referencedRelation: "academic_years"; referencedColumns: ["id"] }]
      >;
      students: Table<
        { profile_id: string; program_id: string | null; year_level: number | null } & Stamps,
        "profile_id",
        [
          { foreignKeyName: "students_profile_id_fkey"; columns: ["profile_id"]; isOneToOne: true; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "students_program_id_fkey"; columns: ["program_id"]; isOneToOne: false; referencedRelation: "programs"; referencedColumns: ["id"] },
        ]
      >;
      system_settings: Table<
        {
          id: boolean;
          timezone: string;
          open_time: string;
          close_time: string;
          operating_days: number[];
          grace_minutes: number;
          early_checkin_minutes: number;
          open_noshow_to_walkins: boolean;
          require_reservation_approval: boolean;
          max_advance_days: number;
          min_reservation_minutes: number;
          max_reservation_minutes: number;
          student_email_domain: string;
          updated_at: string;
        },
        never
      >;
    };
    Views: { [_ in never]: never };
    Functions: {
      cancel_reservation: { Args: { p_reservation: string; p_reason?: string }; Returns: undefined };
      create_reservation: {
        Args: {
          p_room: string;
          p_starts: string;
          p_ends: string;
          p_purpose: ReservationPurpose;
          p_notes?: string;
          p_instructor?: string;
        };
        Returns: Json;
      };
      current_instructor_id: { Args: Record<PropertyKey, never>; Returns: string };
      current_user_role: { Args: Record<PropertyKey, never>; Returns: UserRole };
      decide_reservation: { Args: { p_reservation: string; p_approve: boolean; p_reason?: string }; Returns: undefined };
      delete_sample_data: { Args: Record<PropertyKey, never>; Returns: undefined };
      extend_occupancy: { Args: { p_occupancy: string; p_new_end: string }; Returns: undefined };
      get_room_day: {
        Args: { p_room: string; p_date: string };
        Returns: {
          kind: string;
          ref_id: string;
          label: string;
          instructor_name: string;
          starts_at: string;
          ends_at: string;
          status: string;
        }[];
      };
      get_room_statuses: {
        Args: Record<PropertyKey, never>;
        Returns: {
          room_id: string;
          room_name: string;
          room_code: string | null;
          floor_level: number;
          floor_name: string;
          sort_order: number;
          room_is_active: boolean;
          status: string;
          occupancy_id: string | null;
          occupant_instructor_id: string | null;
          occupant_name: string | null;
          occupied_since: string | null;
          expected_end_at: string | null;
          is_overdue: boolean;
          hold_kind: string | null;
          hold_label: string | null;
          hold_instructor_name: string | null;
          hold_starts_at: string | null;
          hold_ends_at: string | null;
          hold_no_show: boolean;
          next_kind: string | null;
          next_label: string | null;
          next_instructor_name: string | null;
          next_starts_at: string | null;
          next_ends_at: string | null;
          hold_instructor_id: string | null;
          next_instructor_id: string | null;
        }[];
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean };
      log_sign_in: { Args: Record<PropertyKey, never>; Returns: undefined };
      occupy_room: { Args: { p_room: string; p_expected_end: string }; Returns: string };
      release_room: { Args: { p_occupancy: string; p_reason?: string }; Returns: undefined };
      release_schedule_occurrence: { Args: { p_schedule: string; p_date: string }; Returns: string };
      revoke_schedule_release: { Args: { p_release: string }; Returns: undefined };
      signup_email_domain: { Args: Record<PropertyKey, never>; Returns: string };
    };
    Enums: {
      occupancy_status: OccupancyStatus;
      release_status: ReleaseStatus;
      reservation_purpose: ReservationPurpose;
      reservation_status: ReservationStatus;
      semester_term: SemesterTerm;
      user_role: UserRole;
    };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database["public"];
export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];
export type RoomStatusRow = PublicSchema["Functions"]["get_room_statuses"]["Returns"][number];
export type RoomDayRow = PublicSchema["Functions"]["get_room_day"]["Returns"][number];
