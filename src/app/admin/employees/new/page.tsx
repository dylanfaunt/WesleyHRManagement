"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BulkEmployeeForm } from "@/components/admin/BulkEmployeeForm";
import { MinistryAreaCheckboxes } from "@/components/admin/MinistryAreaCheckboxes";
import type { EmployeeRole, MinistryAreaRow } from "@/lib/types";

type Mode = "single" | "bulk";

export default function NewEmployeePage() {
  const [mode, setMode] = useState<Mode>("single");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<EmployeeRole>("employee");
  const [pin, setPin] = useState("");
  const [exemptFromAttendance, setExemptFromAttendance] = useState(false);
  const [ministryAreaIds, setMinistryAreaIds] = useState<string[]>([]);
  const [areas, setAreas] = useState<MinistryAreaRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/ministry-areas")
      .then((res) => (res.ok ? res.json() : { areas: [] }))
      .then((data) => setAreas(data.areas))
      .catch(() => setAreas([]));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!fullName.trim()) {
      setError("Name is required");
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setError("PIN must be exactly 4 digits");
      return;
    }

    setSubmitting(true);
    setError(null);

    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: fullName.trim(),
        role,
        pin,
        ministry_area_ids: ministryAreaIds,
        exempt_from_attendance: exemptFromAttendance,
      }),
    });

    setSubmitting(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Something went wrong");
      return;
    }

    window.location.href = "/admin/employees";
  }

  async function handleBulkSubmit(
    entries: { full_name: string; pin: string }[],
    bulkRole: EmployeeRole,
    bulkMinistryAreaIds: string[]
  ): Promise<string | null> {
    const res = await fetch("/api/employees/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entries, role: bulkRole, ministry_area_ids: bulkMinistryAreaIds }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return data.error || "Something went wrong";
    }

    window.location.href = "/admin/employees";
    return null;
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-8">
      <Link href="/admin/employees" className="text-brand underline">
        ← Employees
      </Link>

      <h1 className="text-2xl font-bold text-brand-dark">Add employee</h1>

      <div className="flex rounded-lg border border-brand-muted p-1">
        <button
          onClick={() => setMode("single")}
          className={`flex-1 rounded-md py-2 text-sm font-medium ${
            mode === "single" ? "bg-brand-dark text-white" : "text-brand-dark"
          }`}
        >
          Add one
        </button>
        <button
          onClick={() => setMode("bulk")}
          className={`flex-1 rounded-md py-2 text-sm font-medium ${
            mode === "bulk" ? "bg-brand-dark text-white" : "text-brand-dark"
          }`}
        >
          Add several
        </button>
      </div>

      {mode === "single" ? (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-brand-dark">Full name</span>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-brand-dark">PIN (4 digits)</span>
            <input
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-brand-dark">Role</span>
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

          <MinistryAreaCheckboxes
            areas={areas}
            selectedIds={ministryAreaIds}
            onChange={setMinistryAreaIds}
          />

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

          {error && <p className="text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-brand-dark px-4 py-3 font-medium text-white disabled:opacity-50"
          >
            {submitting ? "Adding…" : "Add employee"}
          </button>
        </form>
      ) : (
        <BulkEmployeeForm areas={areas} onSubmit={handleBulkSubmit} />
      )}

      <p className="text-sm text-brand">
        Tell them their PIN yourself — they&apos;ll use it to sign in directly, no separate
        setup step.
      </p>
    </div>
  );
}
