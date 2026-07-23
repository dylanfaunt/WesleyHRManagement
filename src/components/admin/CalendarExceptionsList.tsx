"use client";

import { useState } from "react";
import type { CalendarExceptionRow } from "@/lib/types";

function formatDate(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

interface CalendarExceptionsListProps {
  exceptions: CalendarExceptionRow[];
  onAdd: (input: { label: string; start_date: string; end_date: string }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function CalendarExceptionsList({
  exceptions,
  onAdd,
  onDelete,
}: CalendarExceptionsListProps) {
  const [label, setLabel] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleAdd() {
    if (!label.trim() || !startDate || !endDate) {
      setError("Label, start date, and end date are all required");
      return;
    }
    if (endDate < startDate) {
      setError("End date must be on or after the start date");
      return;
    }

    setSubmitting(true);
    setError(null);
    await onAdd({ label: label.trim(), start_date: startDate, end_date: endDate });
    setSubmitting(false);
    setLabel("");
    setStartDate("");
    setEndDate("");
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-brand-muted px-4 py-3">
      <p className="font-medium text-brand-dark">Holidays &amp; breaks</p>

      {exceptions.length === 0 && (
        <p className="text-sm text-brand">No non-work days added yet.</p>
      )}

      <div className="flex flex-col divide-y divide-brand-muted">
        {exceptions.map((exception) => (
          <div key={exception.id} className="flex items-center justify-between py-2">
            <div className="flex flex-col">
              <span className="text-brand-dark">{exception.label}</span>
              <span className="text-xs text-brand">
                {formatDate(exception.start_date)} – {formatDate(exception.end_date)}
              </span>
            </div>
            <button onClick={() => onDelete(exception.id)} className="text-sm text-red-600 underline">
              Remove
            </button>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 border-t border-brand-muted pt-3">
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Label (e.g. Winter Break)"
          className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
        />
        <div className="flex gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="flex-1 rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="flex-1 rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          disabled={submitting}
          onClick={handleAdd}
          className="rounded-lg bg-brand-dark px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Add
        </button>
      </div>
    </div>
  );
}
