"use client";

import { useState } from "react";

interface SemesterResetPanelProps {
  onReset: (selection: {
    lateCounts: boolean;
    personalDays: boolean;
    sickDays: boolean;
    noShowCounts: boolean;
    missedClockOutCounts: boolean;
  }) => Promise<void>;
}

export function SemesterResetPanel({ onReset }: SemesterResetPanelProps) {
  const [lateCounts, setLateCounts] = useState(false);
  const [personalDays, setPersonalDays] = useState(false);
  const [sickDays, setSickDays] = useState(false);
  const [noShowCounts, setNoShowCounts] = useState(false);
  const [missedClockOutCounts, setMissedClockOutCounts] = useState(false);
  const [resetting, setResetting] = useState(false);

  const nothingSelected =
    !lateCounts && !personalDays && !sickDays && !noShowCounts && !missedClockOutCounts;

  async function handleReset() {
    const items = [
      lateCounts && "late-arrival counts",
      personalDays && "personal day balances (back to 4)",
      sickDays && "sick day balances (back to 6)",
      noShowCounts && "no-show counts",
      missedClockOutCounts && "missed clock-out counts",
    ].filter(Boolean);

    const confirmed = window.confirm(
      `Reset the following for every employee?\n\n${items.join("\n")}\n\nThis can't be undone.`
    );
    if (!confirmed) return;

    setResetting(true);
    await onReset({ lateCounts, personalDays, sickDays, noShowCounts, missedClockOutCounts });
    setResetting(false);
    setLateCounts(false);
    setPersonalDays(false);
    setSickDays(false);
    setNoShowCounts(false);
    setMissedClockOutCounts(false);
    window.alert("Reset complete.");
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-brand-muted px-4 py-3">
      <p className="font-medium text-brand-dark">New semester or year</p>
      <p className="text-sm text-brand">
        Select what to reset for every employee at once.
      </p>

      <label className="flex items-center gap-2 text-sm text-brand-dark">
        <input
          type="checkbox"
          checked={lateCounts}
          onChange={(e) => setLateCounts(e.target.checked)}
        />
        Reset late-arrival counts
      </label>
      <label className="flex items-center gap-2 text-sm text-brand-dark">
        <input
          type="checkbox"
          checked={noShowCounts}
          onChange={(e) => setNoShowCounts(e.target.checked)}
        />
        Reset no-show counts
      </label>
      <label className="flex items-center gap-2 text-sm text-brand-dark">
        <input
          type="checkbox"
          checked={missedClockOutCounts}
          onChange={(e) => setMissedClockOutCounts(e.target.checked)}
        />
        Reset missed clock-out counts
      </label>
      <label className="flex items-center gap-2 text-sm text-brand-dark">
        <input
          type="checkbox"
          checked={personalDays}
          onChange={(e) => setPersonalDays(e.target.checked)}
        />
        Reset personal days (to 4)
      </label>
      <label className="flex items-center gap-2 text-sm text-brand-dark">
        <input
          type="checkbox"
          checked={sickDays}
          onChange={(e) => setSickDays(e.target.checked)}
        />
        Reset sick days (to 6)
      </label>

      <button
        disabled={resetting || nothingSelected}
        onClick={handleReset}
        className="rounded-lg border border-red-600 px-3 py-2 text-sm font-medium text-red-600 disabled:opacity-50"
      >
        {resetting ? "Resetting…" : "Reset selected"}
      </button>
    </div>
  );
}
