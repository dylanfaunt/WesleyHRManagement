"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface MissedClockOutFlag {
  id: string;
  employee_id: string;
  full_name: string;
  date: string;
}

function formatDate(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function AdminMissedClockOutsPage() {
  const [flags, setFlags] = useState<MissedClockOutFlag[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dismissingId, setDismissingId] = useState<string | null>(null);

  function load() {
    fetch("/api/missed-clock-outs")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load missed clock-outs");
        return res.json();
      })
      .then((data) => setFlags(data.flags))
      .catch(() => setError("Couldn't load missed clock-outs. Reload to try again."));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDismiss(id: string) {
    setDismissingId(id);
    await fetch(`/api/missed-clock-outs/${id}/dismiss`, { method: "POST" });
    setDismissingId(null);
    load();
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-8">
      <Link href="/admin" className="text-brand underline">
        ← Admin
      </Link>

      <h1 className="text-2xl font-bold text-brand-dark">Missed clock-outs</h1>
      <p className="text-sm text-brand">
        Employees who clocked in but never clocked out that day.
      </p>

      {error && <p className="text-red-600">{error}</p>}
      {!error && !flags && <p className="text-brand-dark">Loading…</p>}
      {flags && flags.length === 0 && (
        <p className="text-center text-brand">Nothing unresolved right now.</p>
      )}

      {flags && flags.length > 0 && (
        <div className="flex flex-col gap-3">
          {flags.map((flag) => (
            <div
              key={flag.id}
              className="flex items-center justify-between rounded-lg border border-brand-muted px-4 py-3"
            >
              <div className="flex flex-col">
                <span className="font-medium text-brand-dark">{flag.full_name}</span>
                <span className="text-sm text-brand">{formatDate(flag.date)}</span>
              </div>
              <button
                disabled={dismissingId === flag.id}
                onClick={() => handleDismiss(flag.id)}
                className="rounded-lg border border-brand-muted px-3 py-2 text-sm font-medium text-brand-dark disabled:opacity-50"
              >
                Acknowledge &amp; dismiss
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
