"use client";

import { useState } from "react";
import { DateTime } from "luxon";
import type { EmployeeRole, TimeOffType } from "@/lib/types";
import { CHURCH_TIMEZONE } from "@/lib/hours/calculate";

export interface RequestFormValues {
  type: TimeOffType;
  start_date: string;
  end_date: string;
  notes?: string;
  arrival_time?: string;
}

interface RequestFormProps {
  role: EmployeeRole;
  onSubmit: (values: RequestFormValues) => Promise<string | null>; // returns an error message, or null on success
}

const TYPE_OPTIONS: { value: TimeOffType; label: string }[] = [
  { value: "personal", label: "Personal day" },
  { value: "sick", label: "Sick" },
  { value: "late_arrival", label: "Late arrival" },
];

const PERSONAL_DAY_MIN_NOTICE_DAYS = 2; // 48 hours, in calendar days

function earliestPersonalDayDate(): string {
  return DateTime.now().setZone(CHURCH_TIMEZONE).plus({ days: PERSONAL_DAY_MIN_NOTICE_DAYS }).toISODate() as string;
}

export function RequestForm({ role, onSubmit }: RequestFormProps) {
  const [type, setType] = useState<TimeOffType>("personal");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [notes, setNotes] = useState("");
  const [rescheduledDiscipleship, setRescheduledDiscipleship] = useState(false);
  const [notifiedDirector, setNotifiedDirector] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handleTypeChange(next: TimeOffType) {
    setType(next);
    // A fresh set of confirmations is required every time the type changes.
    setRescheduledDiscipleship(false);
    setNotifiedDirector(false);
  }

  const isPersonal = type === "personal";
  const isLateArrival = type === "late_arrival";
  const requiresDirectorCheck = isPersonal && role === "employee";
  const confirmationsComplete =
    !isPersonal || (rescheduledDiscipleship && (!requiresDirectorCheck || notifiedDirector));
  const lateArrivalFieldsComplete = !isLateArrival || (arrivalTime !== "" && notes.trim() !== "");
  const canSubmit = confirmationsComplete && lateArrivalFieldsComplete;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!startDate || (!isLateArrival && !endDate)) {
      setError(isLateArrival ? "Please choose a date" : "Please choose both a start and end date");
      return;
    }
    if (!isLateArrival && endDate < startDate) {
      setError("End date must be on or after the start date");
      return;
    }
    if (isPersonal && startDate < earliestPersonalDayDate()) {
      setError(
        `Personal days require 48 hours notice — the earliest available date is ${earliestPersonalDayDate()}`
      );
      return;
    }
    if (isPersonal && !confirmationsComplete) {
      setError("Please check the box(es) above to confirm before submitting");
      return;
    }
    if (isLateArrival && !lateArrivalFieldsComplete) {
      setError("Please provide your time of arrival and an explanation before submitting");
      return;
    }

    setSubmitting(true);
    setError(null);
    const submitError = await onSubmit({
      type,
      start_date: startDate,
      end_date: isLateArrival ? startDate : endDate,
      notes: notes.trim() || undefined,
      arrival_time: isLateArrival ? arrivalTime : undefined,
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
          onChange={(e) => handleTypeChange(e.target.value as TimeOffType)}
          className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
        >
          {TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      {isPersonal && (
        <p className="text-sm text-brand">
          Personal days require 48 hours notice — earliest available date is{" "}
          {earliestPersonalDayDate()}.
        </p>
      )}

      {isLateArrival && (
        <p className="text-sm text-brand">
          No limit on late-arrival requests — just let us know when you&apos;ll arrive and why.
        </p>
      )}

      {isLateArrival ? (
        <div className="flex gap-3">
          <label className="flex flex-1 flex-col gap-1">
            <span className="text-sm font-medium text-brand-dark">Date</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1">
            <span className="text-sm font-medium text-brand-dark">Time of arrival</span>
            <input
              type="time"
              value={arrivalTime}
              onChange={(e) => setArrivalTime(e.target.value)}
              className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
            />
          </label>
        </div>
      ) : (
        <div className="flex gap-3">
          <label className="flex flex-1 flex-col gap-1">
            <span className="text-sm font-medium text-brand-dark">Start date</span>
            <input
              type="date"
              value={startDate}
              min={isPersonal ? earliestPersonalDayDate() : undefined}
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
      )}

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-brand-dark">
          {isLateArrival ? "Explanation (required)" : "Notes (optional)"}
        </span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
        />
      </label>

      {isPersonal && (
        <div className="flex flex-col gap-2 rounded-lg border border-brand-muted px-3 py-3">
          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              checked={rescheduledDiscipleship}
              onChange={(e) => setRescheduledDiscipleship(e.target.checked)}
              className="mt-1"
            />
            <span className="text-sm text-brand-dark">I have rescheduled my discipleship(s)</span>
          </label>

          {requiresDirectorCheck && (
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={notifiedDirector}
                onChange={(e) => setNotifiedDirector(e.target.checked)}
                className="mt-1"
              />
              <span className="text-sm text-brand-dark">
                I&apos;ve checked with my Ministry Area Director(s) about these days
              </span>
            </label>
          )}
        </div>
      )}

      {error && <p className="text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting || !canSubmit}
        className="rounded-lg bg-brand-dark px-4 py-3 font-medium text-white disabled:opacity-50"
      >
        {submitting ? "Submitting…" : "Submit request"}
      </button>
    </form>
  );
}
