"use client";

import { useState } from "react";
import { MinistryAreaCheckboxes } from "@/components/admin/MinistryAreaCheckboxes";
import type { EmployeeRole, EmployeeRow, MinistryAreaRow } from "@/lib/types";

type AdminEmployee = Omit<EmployeeRow, "pin_hash" | "pin"> & { ministry_area_ids: string[] };

export interface EmployeeInfoUpdate {
  full_name: string;
  role: EmployeeRole;
  active: boolean;
  exempt_from_attendance: boolean;
  is_lead_director: boolean;
  personal_balance_days: number;
  sick_balance_days: number;
  late_clock_in_count: number;
  no_show_count: number;
  missed_clock_out_count: number;
  ministry_area_ids: string[];
}

interface EmployeeInfoFormProps {
  employee: AdminEmployee;
  areas: MinistryAreaRow[];
  onSave: (updates: EmployeeInfoUpdate) => Promise<void>;
  onResetPin: () => Promise<void>;
  onSetNewPin: (pin: string) => Promise<string | null>; // returns an error message, or null on success
}

export function EmployeeInfoForm({
  employee,
  areas,
  onSave,
  onResetPin,
  onSetNewPin,
}: EmployeeInfoFormProps) {
  const [fullName, setFullName] = useState(employee.full_name);
  const [role, setRole] = useState<EmployeeRole>(employee.role);
  const [active, setActive] = useState(employee.active);
  const [exemptFromAttendance, setExemptFromAttendance] = useState(
    employee.exempt_from_attendance
  );
  const [isLeadDirector, setIsLeadDirector] = useState(employee.is_lead_director);
  const [personalBalance, setPersonalBalance] = useState(String(employee.personal_balance_days));
  const [sickBalance, setSickBalance] = useState(String(employee.sick_balance_days));
  const [lateCount, setLateCount] = useState(String(employee.late_clock_in_count));
  const [noShowCount, setNoShowCount] = useState(String(employee.no_show_count));
  const [missedClockOutCount, setMissedClockOutCount] = useState(
    String(employee.missed_clock_out_count)
  );
  const [ministryAreaIds, setMinistryAreaIds] = useState<string[]>(employee.ministry_area_ids);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [newPinError, setNewPinError] = useState<string | null>(null);
  const [settingPin, setSettingPin] = useState(false);

  async function handleSave() {
    setSaving(true);
    await onSave({
      full_name: fullName.trim(),
      role,
      active,
      exempt_from_attendance: exemptFromAttendance,
      is_lead_director: isLeadDirector,
      personal_balance_days: Number(personalBalance) || 0,
      sick_balance_days: Number(sickBalance) || 0,
      late_clock_in_count: Number(lateCount) || 0,
      no_show_count: Number(noShowCount) || 0,
      missed_clock_out_count: Number(missedClockOutCount) || 0,
      ministry_area_ids: ministryAreaIds,
    });
    setSaving(false);
  }

  async function handleResetPin() {
    const confirmed = window.confirm(
      `Clear ${employee.full_name}'s PIN? They'll be prompted to choose a new one next time they log in via staff login.`
    );
    if (!confirmed) return;

    setResetting(true);
    await onResetPin();
    setResetting(false);
  }

  async function handleSetNewPin() {
    if (!/^\d{4}$/.test(newPin)) {
      setNewPinError("PIN must be exactly 4 digits");
      return;
    }
    setSettingPin(true);
    setNewPinError(null);
    const error = await onSetNewPin(newPin);
    setSettingPin(false);
    if (error) {
      setNewPinError(error);
    } else {
      setNewPin("");
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-brand-muted px-4 py-3">
      <p className="font-medium text-brand-dark">Employee info</p>

      <label className="flex flex-col gap-1">
        <span className="text-sm text-brand-dark">Full name</span>
        <input
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm text-brand-dark">Role</span>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as EmployeeRole)}
          className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
        >
          <option value="employee">Employee</option>
          <option value="director">Director</option>
          <option value="admin">Admin</option>
        </select>
      </label>

      <label className="flex items-center gap-2">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
        <span className="text-sm text-brand-dark">Active</span>
      </label>

      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={exemptFromAttendance}
          onChange={(e) => setExemptFromAttendance(e.target.checked)}
        />
        <span className="text-sm text-brand-dark">
          Shared/generic account (exempt from no-show and late-arrival tracking)
        </span>
      </label>

      {role === "director" && (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={isLeadDirector}
            onChange={(e) => setIsLeadDirector(e.target.checked)}
          />
          <span className="text-sm text-brand-dark">
            Lead Director (can also approve/deny late-arrival requests from anyone, org-wide)
          </span>
        </label>
      )}

      <MinistryAreaCheckboxes areas={areas} selectedIds={ministryAreaIds} onChange={setMinistryAreaIds} />

      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-brand-dark">Personal</span>
          <input
            type="number"
            step="0.5"
            value={personalBalance}
            onChange={(e) => setPersonalBalance(e.target.value)}
            className="rounded-lg border border-brand-muted px-2 py-2 text-brand-dark"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-brand-dark">Sick</span>
          <input
            type="number"
            step="0.5"
            value={sickBalance}
            onChange={(e) => setSickBalance(e.target.value)}
            className="rounded-lg border border-brand-muted px-2 py-2 text-brand-dark"
          />
        </label>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm text-brand-dark">
          Late arrivals this semester
          {employee.late_alert_threshold_reached > 0 && (
            <span className="ml-1 text-xs text-red-600">
              (admins alerted at {employee.late_alert_threshold_reached})
            </span>
          )}
        </span>
        <input
          type="number"
          step="1"
          min="0"
          value={lateCount}
          onChange={(e) => setLateCount(e.target.value)}
          className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm text-brand-dark">No-shows this semester</span>
        <input
          type="number"
          step="1"
          min="0"
          value={noShowCount}
          onChange={(e) => setNoShowCount(e.target.value)}
          className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm text-brand-dark">Missed clock-outs this semester</span>
        <input
          type="number"
          step="1"
          min="0"
          value={missedClockOutCount}
          onChange={(e) => setMissedClockOutCount(e.target.value)}
          className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
        />
      </label>

      <button
        disabled={saving}
        onClick={handleSave}
        className="rounded-lg bg-brand-dark px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {saving ? "Saving…" : "Save changes"}
      </button>

      <div className="flex flex-col gap-2 border-t border-brand-muted pt-3">
        <p className="text-sm font-medium text-brand-dark">PIN</p>

        <div className="flex gap-2">
          <input
            inputMode="numeric"
            maxLength={4}
            placeholder="New PIN"
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            className="w-24 rounded-lg border border-brand-muted px-2 py-2 text-center text-brand-dark"
          />
          <button
            disabled={settingPin}
            onClick={handleSetNewPin}
            className="flex-1 rounded-lg bg-brand-dark px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Set new PIN
          </button>
        </div>
        {newPinError && <p className="text-sm text-red-600">{newPinError}</p>}

        <button
          disabled={resetting}
          onClick={handleResetPin}
          className="rounded-lg border border-brand-muted px-3 py-2 text-sm font-medium text-brand-dark disabled:opacity-50"
        >
          Clear PIN (let them choose their own via staff login)
        </button>
      </div>
    </div>
  );
}
