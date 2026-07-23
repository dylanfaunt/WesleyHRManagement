"use client";

import { useState } from "react";
import Link from "next/link";
import type { EmployeeRole } from "@/lib/types";

export default function NewEmployeePage() {
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<EmployeeRole>("employee");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!fullName.trim()) {
      setError("Name is required");
      return;
    }

    setSubmitting(true);
    setError(null);

    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name: fullName.trim(), role }),
    });

    setSubmitting(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Something went wrong");
      return;
    }

    window.location.href = "/admin/employees";
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-8">
      <Link href="/admin/employees" className="text-brand underline">
        ← Employees
      </Link>

      <h1 className="text-2xl font-bold text-brand-dark">Add employee</h1>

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
          <span className="text-sm font-medium text-brand-dark">Role</span>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as EmployeeRole)}
            className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
          >
            <option value="employee">Employee</option>
            <option value="admin">Admin</option>
          </select>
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

      <p className="text-sm text-brand">
        They&apos;ll choose their own 4-digit PIN the first time they select their name on
        the kiosk or staff login.
      </p>
    </div>
  );
}
