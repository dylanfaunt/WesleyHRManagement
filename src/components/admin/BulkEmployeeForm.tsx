"use client";

import { useState } from "react";
import { MinistryAreaCheckboxes } from "@/components/admin/MinistryAreaCheckboxes";
import type { EmployeeRole, MinistryAreaRow } from "@/lib/types";

function parseNames(text: string): string[] {
  return text
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

interface BulkEmployeeFormProps {
  areas: MinistryAreaRow[];
  onSubmit: (
    entries: { full_name: string; pin: string }[],
    role: EmployeeRole,
    ministryAreaIds: string[]
  ) => Promise<string | null>; // returns an error message, or null on success
}

export function BulkEmployeeForm({ areas, onSubmit }: BulkEmployeeFormProps) {
  const [text, setText] = useState("");
  const [namesConfirmed, setNamesConfirmed] = useState(false);
  const [pins, setPins] = useState<Record<string, string>>({});
  const [role, setRole] = useState<EmployeeRole>("employee");
  const [ministryAreaIds, setMinistryAreaIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const names = parseNames(text);
  const duplicates = names.filter((name, i) => names.indexOf(name) !== i);
  const uniqueDuplicates = [...new Set(duplicates)];

  function keyFor(name: string, index: number): string {
    return `${index}:${name}`;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!namesConfirmed) {
      if (names.length === 0) {
        setError("Add at least one name");
        return;
      }
      setNamesConfirmed(true);
      setError(null);
      return;
    }

    const entries = names.map((name, i) => ({
      full_name: name,
      pin: (pins[keyFor(name, i)] || "").trim(),
    }));

    const missingPin = entries.find((entry) => !/^\d{4}$/.test(entry.pin));
    if (missingPin) {
      setError(`Enter a 4-digit PIN for every name (missing/invalid for "${missingPin.full_name}")`);
      return;
    }

    setSubmitting(true);
    setError(null);
    const submitError = await onSubmit(entries, role, ministryAreaIds);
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
          onChange={(e) => {
            setText(e.target.value);
            setNamesConfirmed(false);
          }}
          rows={8}
          placeholder={"Jane Doe\nJohn Smith\nMaria Garcia"}
          className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
        />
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

      {namesConfirmed && (
        <>
          <div className="flex flex-col gap-2 rounded-lg border border-brand-muted p-3">
            <p className="text-sm font-medium text-brand-dark">
              Enter each person&apos;s PIN (tell them yourself, offline)
            </p>
            {names.map((name, i) => {
              const key = keyFor(name, i);
              return (
                <div key={key} className="flex items-center gap-2">
                  <span className="flex-1 text-sm text-brand-dark">{name}</span>
                  <input
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="PIN"
                    value={pins[key] || ""}
                    onChange={(e) =>
                      setPins((prev) => ({
                        ...prev,
                        [key]: e.target.value.replace(/\D/g, "").slice(0, 4),
                      }))
                    }
                    className="w-20 rounded-lg border border-brand-muted px-2 py-1 text-center text-brand-dark"
                  />
                </div>
              );
            })}
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium text-brand-dark">Role (applies to all)</span>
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
        </>
      )}

      {error && <p className="text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting || names.length === 0}
        className="rounded-lg bg-brand-dark px-4 py-3 font-medium text-white disabled:opacity-50"
      >
        {submitting
          ? "Adding…"
          : namesConfirmed
            ? `Add ${names.length} employee${names.length === 1 ? "" : "s"}`
            : "Next: set PINs"}
      </button>
    </form>
  );
}
