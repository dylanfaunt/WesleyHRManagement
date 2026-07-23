"use client";

import { useState } from "react";
import type { EmployeeRole, EmployeeRow } from "@/lib/types";

type AdminEmployee = Omit<EmployeeRow, "pin_hash">;

export interface EmployeeInfoUpdate {
  full_name: string;
  role: EmployeeRole;
  active: boolean;
  pto_balance_days: number;
  personal_balance_days: number;
  sick_balance_days: number;
  late_clock_in_count: number;
}

interface EmployeeInfoFormProps {
  employee: AdminEmployee;
  onSave: (updates: EmployeeInfoUpdate) => Promise<void>;
  onResetPin: () => Promise<void>;
}

export function EmployeeInfoForm({ employee, onSave, onResetPin }: EmployeeInfoFormProps) {
  const [fullName, setFullName] = useState(employee.full_name);
  const [role, setRole] = useState<EmployeeRole>(employee.role);
  const [active, setActive] = useState(employee.active);
  const [ptoBalance, setPtoBalance] = useState(String(employee.pto_balance_days));
  const [personalBalance, setPersonalBalance] = useState(String(employee.personal_balance_days));
  const [sickBalance, setSickBalance] = useState(String(employee.sick_balance_days));
  const [lateCount, setLateCount] = useState(String(employee.late_clock_in_count));
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  async function handleSave() {
    setSaving(true);
    await onSave({
      full_name: fullName.trim(),
      role,
      active,
      pto_balance_days: Number(ptoBalance) || 0,
      personal_balance_days: Number(personalBalance) || 0,
      sick_balance_days: Number(sickBalance) || 0,
      late_clock_in_count: Number(lateCount) || 0,
    });
    setSaving(false);
  }

  async function handleResetPin() {
    const confirmed = window.confirm(
      `Reset ${employee.full_name}'s PIN? They'll be prompted to choose a new one next time they log in.`
    );
    if (!confirmed) return;

    setResetting(true);
    await onResetPin();
    setResetting(false);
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
          <option value="admin">Admin</option>
        </select>
      </label>

      <label className="flex items-center gap-2">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
        <span className="text-sm text-brand-dark">Active</span>
      </label>

      <div className="grid grid-cols-3 gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-brand-dark">PTO days</span>
          <input
            type="number"
            step="0.5"
            value={ptoBalance}
            onChange={(e) => setPtoBalance(e.target.value)}
            className="rounded-lg border border-brand-muted px-2 py-2 text-brand-dark"
          />
        </label>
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
          {employee.late_alert_sent && (
            <span className="ml-1 text-xs text-red-600">(admins already alerted)</span>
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

      <div className="flex gap-2">
        <button
          disabled={saving}
          onClick={handleSave}
          className="flex-1 rounded-lg bg-brand-dark px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
        <button
          disabled={resetting}
          onClick={handleResetPin}
          className="flex-1 rounded-lg border border-brand-muted px-3 py-2 text-sm font-medium text-brand-dark disabled:opacity-50"
        >
          Reset PIN
        </button>
      </div>
    </div>
  );
}
