"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EmployeeTable } from "@/components/admin/EmployeeTable";
import type { EmployeeRow } from "@/lib/types";

type AdminEmployee = Omit<EmployeeRow, "pin_hash" | "pin">;

export default function AdminEmployeesPage() {
  const [employees, setEmployees] = useState<AdminEmployee[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showInactive, setShowInactive] = useState(false);

  useEffect(() => {
    let ignore = false;

    fetch(`/api/employees?includeInactive=${showInactive}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load employees");
        return res.json();
      })
      .then((data) => {
        if (!ignore) setEmployees(data.employees);
      })
      .catch(() => {
        if (!ignore) setError("Couldn't load employees. Reload to try again.");
      });

    return () => {
      ignore = true;
    };
  }, [showInactive]);

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-8">
      <Link href="/admin" className="text-brand underline">
        ← Admin
      </Link>

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-brand-dark">Employees</h1>
        <Link
          href="/admin/employees/new"
          className="rounded-lg bg-brand-dark px-3 py-2 text-sm font-medium text-white"
        >
          Add employee
        </Link>
      </div>
      <p className="text-sm text-brand">Select an employee to edit their info or clock history.</p>

      {/* Raw file download from an API route, not a page — next/link isn't appropriate here. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a
        href="/api/employees/export"
        className="rounded-lg border border-brand-muted px-4 py-3 text-center font-medium text-brand-dark"
      >
        Export CSV (everyone&apos;s stats)
      </a>

      <label className="flex items-center gap-2 text-sm text-brand-dark">
        <input
          type="checkbox"
          checked={showInactive}
          onChange={(e) => setShowInactive(e.target.checked)}
        />
        Show deactivated employees
      </label>

      {error && <p className="text-red-600">{error}</p>}
      {!error && !employees && <p className="text-brand-dark">Loading…</p>}
      {employees && <EmployeeTable employees={employees} />}
    </div>
  );
}
