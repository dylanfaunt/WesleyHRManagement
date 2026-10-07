export type EmployeeRole = "employee" | "admin" | "director";
export type ClockEventType = "clock_in" | "clock_out";
export type TimeOffType = "personal" | "sick" | "late_arrival";
export type RequestStatus = "pending" | "approved" | "denied";

export interface EmployeeRow {
  id: string;
  full_name: string;
  pin_hash: string | null;
  pin: string | null;
  role: EmployeeRole;
  active: boolean;
  personal_balance_days: number;
  sick_balance_days: number;
  failed_pin_attempts: number;
  pin_locked_until: string | null;
  last_reminder_sent_at: string | null;
  late_clock_in_count: number;
  late_alert_threshold_reached: number;
  no_show_count: number;
  missed_clock_out_count: number;
  exempt_from_attendance: boolean;
  is_lead_director: boolean;
  created_at: string;
  updated_at: string;
}

export interface MinistryAreaRow {
  id: string;
  name: string;
  created_at: string;
}

export interface EmployeeListItem {
  id: string;
  full_name: string;
  needsSetup: boolean;
}

export interface ClockEventRow {
  id: string;
  employee_id: string;
  event_type: ClockEventType;
  occurred_at: string;
  source: string;
  corrected_by: string | null;
  created_at: string;
}

export interface TimeOffRequestRow {
  id: string;
  employee_id: string;
  type: TimeOffType;
  start_date: string;
  end_date: string;
  notes: string | null;
  arrival_time: string | null; // "HH:mm:ss" — only set for late_arrival requests
  status: RequestStatus;
  decided_by: string | null;
  decided_at: string | null;
  created_at: string;
}

export interface WorkScheduleDayRow {
  day_of_week: number; // Luxon weekday: 1=Monday ... 7=Sunday
  is_work_day: boolean;
  late_threshold_time: string | null; // "HH:mm:ss"
}

export interface CalendarExceptionRow {
  id: string;
  label: string;
  start_date: string;
  end_date: string;
  created_at: string;
}

export interface NoShowFlagRow {
  id: string;
  employee_id: string;
  date: string;
  dismissed_at: string | null;
  dismissed_by: string | null;
  created_at: string;
}

export interface MissedClockOutFlagRow {
  id: string;
  employee_id: string;
  date: string;
  dismissed_at: string | null;
  dismissed_by: string | null;
  created_at: string;
}

export interface PushSubscriptionRow {
  id: string;
  employee_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  created_at: string;
}
