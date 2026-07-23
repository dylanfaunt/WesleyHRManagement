"use client";

import { useState } from "react";
import type { EmployeeRole } from "@/lib/types";

function parseNames(text: string): string[] {
  return text
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

interface BulkEmployeeFormProps {
  onSubmit: (fullNames: string[], role: EmployeeRole) => Promise<string | null>; // returns an error message, or null on success
}

export function BulkEmployeeForm({ onSubmit }: BulkEmployeeFormProps) {
  const [text, setText] = useState("");
  const [role, setRole] = useState<EmployeeRole>("employee");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const names = parseNames(text);
  const duplicates = names.filter((name, i) => names.indexOf(name) !== i);
  const uniqueDuplicates = [...new Set(duplicates)];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (names.length === 0) {
      setError("Add at least one name");
      return;
    }

    setSubmitting(true);
    setError(null);
    const submitError = await onSubmit(names, role);
    setSubmitting(false);

    if (submitError) setError(submitError);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-brand-dark">
          Names — one per line, or comma-separated
        </span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          placeholder={"Jane Doe\nJohn Smith\nMaria Garcia"}
          className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-brand-dark">Role (applies to all)</span>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as EmployeeRole)}
          className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
        >
          <option value="employee">Employee</option>
          <option value="admin">Admin</option>
        </select>
      </label>

      <p className="text-sm text-brand">
        {names.length === 0
          ? "No names detected yet"
          : `${names.length} employee${names.length === 1 ? "" : "s"} detected`}
      </p>

      {uniqueDuplicates.length > 0 && (
        <p className="text-sm text-red-600">
          Repeated name{uniqueDuplicates.length === 1 ? "" : "s"}: {uniqueDuplicates.join(", ")}
          — each will be added as a separate employee unless you remove the duplicate.
        </p>
      )}

      {error && <p className="text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting || names.length === 0}
        className="rounded-lg bg-brand-dark px-4 py-3 font-medium text-white disabled:opacity-50"
      >
        {submitting
          ? "Adding…"
          : `Add ${names.length || ""} employee${names.length === 1 ? "" : "s"}`.trim()}
      </button>
    </form>
  );
}
