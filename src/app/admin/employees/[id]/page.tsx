"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import { EmployeeInfoForm, type EmployeeInfoUpdate } from "@/components/admin/EmployeeInfoForm";
import type { ClockEventRow, ClockEventType, EmployeeRow, MinistryAreaRow } from "@/lib/types";
import { CHURCH_TIMEZONE, type HoursResult } from "@/lib/hours/calculate";

type AdminEmployee = Omit<EmployeeRow, "pin_hash" | "pin"> & { ministry_area_ids: string[] };

interface ClockEventsData {
  employee: { id: string; full_name: string };
  events: ClockEventRow[];
  hours: HoursResult;
}

function toDatetimeLocal(iso: string): string {
  return DateTime.fromISO(iso, { zone: CHURCH_TIMEZONE }).toFormat("yyyy-MM-dd'T'HH:mm");
}

function fromDatetimeLocal(value: string): string {
  return DateTime.fromISO(value, { zone: CHURCH_TIMEZONE }).toUTC().toISO() as string;
}

function formatDisplay(iso: string): string {
  return DateTime.fromISO(iso, { zone: CHURCH_TIMEZONE }).toFormat("EEE MMM d, h:mm a");
}

export default function AdminEmployeeClockEventsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [employee, setEmployee] = useState<AdminEmployee | null>(null);
  const [areas, setAreas] = useState<MinistryAreaRow[]>([]);
  const [data, setData] = useState<ClockEventsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [newType, setNewType] = useState<ClockEventType>("clock_out");
  const [newValue, setNewValue] = useState("");
  const [busy, setBusy] = useState(false);

  function loadEmployee() {
    fetch(`/api/employees/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load employee");
        return res.json();
      })
      .then((json) => setEmployee(json.employee))
      .catch(() => setError("Couldn't load employee. Reload to try again."));
  }

  function load() {
    fetch(`/api/employees/${id}/clock-events`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load clock history");
        return res.json();
      })
      .then((json) => setData(json))
      .catch(() => setError("Couldn't load clock history. Reload to try again."));
  }

  useEffect(() => {
    loadEmployee();
    load();
    fetch("/api/ministry-areas")
      .then((res) => (res.ok ? res.json() : { areas: [] }))
      .then((json) => setAreas(json.areas))
      .catch(() => setAreas([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleSaveInfo(updates: EmployeeInfoUpdate) {
    await fetch(`/api/employees/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    loadEmployee();
  }

  async function handleResetPin() {
    await fetch(`/api/employees/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resetPin: true }),
    });
    loadEmployee();
  }

  async function handleSetNewPin(pin: string): Promise<string | null> {
    const res = await fetch(`/api/employees/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newPin: pin }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      return json.error || "Something went wrong";
    }
    loadEmployee();
    return null;
  }

  async function addEvent(eventType: ClockEventType, datetimeLocal: string) {
    if (!datetimeLocal) return;
    setBusy(true);
    await fetch(`/api/employees/${id}/clock-events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_type: eventType,
        occurred_at: fromDatetimeLocal(datetimeLocal),
      }),
    });
    setBusy(false);
    setNewValue("");
    load();
  }

  async function saveEdit(eventId: string) {
    if (!editValue) return;
    setBusy(true);
    await fetch(`/api/employees/${id}/clock-events`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_id: eventId,
        occurred_at: fromDatetimeLocal(editValue),
      }),
    });
    setBusy(false);
    setEditingId(null);
    load();
  }

  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 text-center">
        <p className="text-lg text-red-600">{error}</p>
      </div>
    );
  }

  if (!data || !employee) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="text-lg text-brand-dark">Loading…</p>
      </div>
    );
  }

  const nowLocal = DateTime.now().setZone(CHURCH_TIMEZONE).toFormat("yyyy-MM-dd'T'HH:mm");

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-8">
      <Link href="/admin/employees" className="text-brand underline">
        ← Employees
      </Link>

      <h1 className="text-2xl font-bold text-brand-dark">{employee.full_name}</h1>

      <EmployeeInfoForm
        employee={employee}
        areas={areas}
        onSave={handleSaveInfo}
        onResetPin={handleResetPin}
        onSetNewPin={handleSetNewPin}
      />

      {data.hours.openSession && (
        <div className="flex flex-col gap-2 rounded-lg bg-brand-muted px-4 py-3">
          <p className="text-brand-dark">
            Currently clocked in since {formatDisplay(data.hours.openSession.since)}
          </p>
          <button
            disabled={busy}
            onClick={() => addEvent("clock_out", nowLocal)}
            className="rounded-lg bg-brand-dark px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Add clock-out now
          </button>
        </div>
      )}

      {data.hours.orphanedSessions.map((s) => (
        <div key={s.start} className="rounded-lg bg-red-50 px-4 py-3 text-red-800">
          Missing clock-out for the session starting {formatDisplay(s.start)}
        </div>
      ))}

      {data.hours.strayClockOuts.map((s) => (
        <div key={s.at} className="rounded-lg bg-red-50 px-4 py-3 text-red-800">
          Unexpected clock-out at {formatDisplay(s.at)} with no matching clock-in
        </div>
      ))}

      <div className="flex flex-col gap-2 rounded-lg border border-brand-muted px-4 py-3">
        <p className="font-medium text-brand-dark">Add a clock event</p>
        <select
          value={newType}
          onChange={(e) => setNewType(e.target.value as ClockEventType)}
          className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
        >
          <option value="clock_in">Clock in</option>
          <option value="clock_out">Clock out</option>
        </select>
        <input
          type="datetime-local"
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
          className="rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
        />
        <button
          disabled={busy || !newValue}
          onClick={() => addEvent(newType, newValue)}
          className="rounded-lg bg-brand-dark px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Add
        </button>
      </div>

      <div className="flex flex-col divide-y divide-brand-muted rounded-lg border border-brand-muted">
        {[...data.events].reverse().map((event) => (
          <div key={event.id} className="flex flex-col gap-2 px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="text-brand-dark">
                {event.event_type === "clock_in" ? "Clock in" : "Clock out"} —{" "}
                {formatDisplay(event.occurred_at)}
              </span>
              <button
                onClick={() => {
                  setEditingId(event.id);
                  setEditValue(toDatetimeLocal(event.occurred_at));
                }}
                className="text-sm text-brand underline"
              >
                Edit
              </button>
            </div>
            {editingId === event.id && (
              <div className="flex gap-2">
                <input
                  type="datetime-local"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  className="flex-1 rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
                />
                <button
                  disabled={busy}
                  onClick={() => saveEdit(event.id)}
                  className="rounded-lg bg-brand-dark px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
