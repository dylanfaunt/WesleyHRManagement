"use client";

import { useState } from "react";
import type { TimeOffType } from "@/lib/types";

export interface RequestFormValues {
  type: TimeOffType;
  start_date: string;
  end_date: string;
  notes?: string;
}

interface RequestFormProps {
  onSubmit: (values: RequestFormValues) => Promise<string | null>; // returns an error message, or null on success
}

const TYPE_OPTIONS: { value: TimeOffType; label: string }[] = [
  { value: "pto", label: "PTO" },
  { value: "personal", label: "Personal day" },
  { value: "sick", label: "Sick" },
];

export function RequestForm({ onSubmit }: RequestFormProps) {
  const [type, setType] = useState<TimeOffType>("pto");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!startDate || !endDate) {
      setError("Please choose both a start and end date");
      return;
    }
    if (endDate < startDate) {
      setError("End date must be on or after the start date");
      return;
    }

    setSubmitting(true);
    setError(null);
    const submitError = await onSubmit({
      type,
      start_date: startDate,
      end_date: endDate,
      notes: notes.trim() || undefined,
    });
    setSubmitting(false);

    if (submitError) setError(submitError);
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-md flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-brand-dark">Type</span>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as TimeOffType)}
          className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
        >
          {TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      <div className="flex gap-3">
        <label className="flex flex-1 flex-col gap-1">
          <span className="text-sm font-medium text-brand-dark">Start date</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
          />
        </label>
        <label className="flex flex-1 flex-col gap-1">
          <span className="text-sm font-medium text-brand-dark">End date</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
          />
        </label>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-brand-dark">Notes (optional)</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
        />
      </label>

      {error && <p className="text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-brand-dark px-4 py-3 font-medium text-white disabled:opacity-50"
      >
        {submitting ? "Submitting…" : "Submit request"}
      </button>
    </form>
  );
}
