"use client";

import { useState } from "react";
import type { WorkScheduleDayRow } from "@/lib/types";

const DAY_LABELS: Record<number, string> = {
  1: "Monday",
  2: "Tuesday",
  3: "Wednesday",
  4: "Thursday",
  5: "Friday",
  6: "Saturday",
  7: "Sunday",
};

interface WeeklyScheduleEditorProps {
  days: WorkScheduleDayRow[];
  onSave: (days: WorkScheduleDayRow[]) => Promise<void>;
}

export function WeeklyScheduleEditor({ days, onSave }: WeeklyScheduleEditorProps) {
  const [draft, setDraft] = useState<WorkScheduleDayRow[]>(days);
  const [saving, setSaving] = useState(false);

  function updateDay(dayOfWeek: number, updates: Partial<WorkScheduleDayRow>) {
    setDraft((prev) =>
      prev.map((d) => (d.day_of_week === dayOfWeek ? { ...d, ...updates } : d))
    );
  }

  async function handleSave() {
    setSaving(true);
    await onSave(draft);
    setSaving(false);
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-brand-muted px-4 py-3">
      <p className="font-medium text-brand-dark">Weekly schedule</p>

      {draft
        .slice()
        .sort((a, b) => a.day_of_week - b.day_of_week)
        .map((day) => (
          <div key={day.day_of_week} className="flex items-center justify-between gap-3">
            <span className="w-24 text-sm text-brand-dark">{DAY_LABELS[day.day_of_week]}</span>
            <input
              type="time"
              value={day.late_threshold_time?.slice(0, 5) ?? ""}
              disabled={!day.is_work_day}
              onChange={(e) =>
                updateDay(day.day_of_week, { late_threshold_time: e.target.value })
              }
              className="rounded-lg border border-brand-muted px-2 py-1 text-brand-dark disabled:opacity-40"
            />
            <label className="flex items-center gap-1 text-sm text-brand-dark">
              <input
                type="checkbox"
                checked={!day.is_work_day}
                onChange={(e) =>
                  updateDay(day.day_of_week, {
                    is_work_day: !e.target.checked,
                    late_threshold_time: e.target.checked
                      ? null
                      : (day.late_threshold_time ?? "09:00"),
                  })
                }
              />
              No work
            </label>
          </div>
        ))}

      <button
        disabled={saving}
        onClick={handleSave}
        className="rounded-lg bg-brand-dark px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {saving ? "Saving…" : "Save schedule"}
      </button>
    </div>
  );
}
