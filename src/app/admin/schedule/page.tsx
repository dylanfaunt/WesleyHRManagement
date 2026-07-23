"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { WeeklyScheduleEditor } from "@/components/admin/WeeklyScheduleEditor";
import { CalendarExceptionsList } from "@/components/admin/CalendarExceptionsList";
import type { CalendarExceptionRow, WorkScheduleDayRow } from "@/lib/types";

export default function AdminSchedulePage() {
  const [days, setDays] = useState<WorkScheduleDayRow[] | null>(null);
  const [exceptions, setExceptions] = useState<CalendarExceptionRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  function loadSchedule() {
    fetch("/api/schedule")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load schedule");
        return res.json();
      })
      .then((data) => setDays(data.days))
      .catch(() => setError("Couldn't load the schedule. Reload to try again."));
  }

  function loadExceptions() {
    fetch("/api/calendar-exceptions")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load calendar");
        return res.json();
      })
      .then((data) => setExceptions(data.exceptions))
      .catch(() => setError("Couldn't load holidays/breaks. Reload to try again."));
  }

  useEffect(() => {
    loadSchedule();
    loadExceptions();
  }, []);

  async function handleSaveSchedule(updatedDays: WorkScheduleDayRow[]) {
    await fetch("/api/schedule", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ days: updatedDays }),
    });
    loadSchedule();
  }

  async function handleAddException(input: {
    label: string;
    start_date: string;
    end_date: string;
  }) {
    await fetch("/api/calendar-exceptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    loadExceptions();
  }

  async function handleDeleteException(id: string) {
    await fetch(`/api/calendar-exceptions/${id}`, { method: "DELETE" });
    loadExceptions();
  }

  async function handleResetLateCounts() {
    const confirmed = window.confirm(
      "Reset every employee's late-arrival count to 0 for the new semester? This can't be undone."
    );
    if (!confirmed) return;

    setResetting(true);
    await fetch("/api/employees/reset-late-counts", { method: "POST" });
    setResetting(false);
    window.alert("Late-arrival counts have been reset.");
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-8">
      <Link href="/admin" className="text-brand underline">
        ← Admin
      </Link>

      <h1 className="text-2xl font-bold text-brand-dark">Schedule &amp; holidays</h1>

      {error && <p className="text-red-600">{error}</p>}

      {days ? (
        <WeeklyScheduleEditor days={days} onSave={handleSaveSchedule} />
      ) : (
        <p className="text-brand-dark">Loading schedule…</p>
      )}

      {exceptions ? (
        <CalendarExceptionsList
          exceptions={exceptions}
          onAdd={handleAddException}
          onDelete={handleDeleteException}
        />
      ) : (
        <p className="text-brand-dark">Loading holidays…</p>
      )}

      <div className="flex flex-col gap-2 rounded-lg border border-brand-muted px-4 py-3">
        <p className="font-medium text-brand-dark">New semester</p>
        <p className="text-sm text-brand">
          Resets every employee&apos;s late-arrival count back to 0 and re-arms the admin
          alert.
        </p>
        <button
          disabled={resetting}
          onClick={handleResetLateCounts}
          className="rounded-lg border border-red-600 px-3 py-2 text-sm font-medium text-red-600 disabled:opacity-50"
        >
          Reset late-arrival counts
        </button>
      </div>
    </div>
  );
}
