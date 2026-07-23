export type EmployeeRole = "employee" | "admin";
export type ClockEventType = "clock_in" | "clock_out";
export type TimeOffType = "pto" | "personal" | "sick";
export type RequestStatus = "pending" | "approved" | "denied";

export interface EmployeeRow {
  id: string;
  full_name: string;
  pin_hash: string | null;
  role: EmployeeRole;
  active: boolean;
  pto_balance_days: number;
  personal_balance_days: number;
  sick_balance_days: number;
  failed_pin_attempts: number;
  pin_locked_until: string | null;
  last_reminder_sent_at: string | null;
  created_at: string;
  updated_at: string;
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
  status: RequestStatus;
  decided_by: string | null;
  decided_at: string | null;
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
