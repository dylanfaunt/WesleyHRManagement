"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TeamStatusTable, type TeamStatusRow } from "@/components/director/TeamStatusTable";
import type { TimeOffRequestRow } from "@/lib/types";

type NamedRequest = TimeOffRequestRow & { employee_name: string };

interface OverviewData {
  scope: "director" | "admin";
  isLeadDirector: boolean;
  approvedRequests: NamedRequest[];
  pendingLateArrivalRequests: NamedRequest[];
  pendingDirectorRequests: NamedRequest[];
  teamStatus: TeamStatusRow[];
}

const TYPE_LABEL: Record<TimeOffRequestRow["type"], string> = {
  personal: "Personal",
  sick: "Sick",
  late_arrival: "Late arrival",
};

function formatDate(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export default function DirectorPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  function load() {
    fetch("/api/director/overview")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load");
        return res.json();
      })
      .then((json) => setData(json))
      .catch(() => setError("Couldn't load your team. Reload to try again."));
  }

  useEffect(() => {
    load();
  }, []);

  async function decide(id: string, decision: "approved" | "denied") {
    setBusyId(id);
    await fetch(`/api/pto/${id}/decision`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    });
    setBusyId(null);
    load();
  }

  function renderPendingCard(r: NamedRequest) {
    return (
      <div key={r.id} className="rounded-lg border border-brand-muted px-4 py-3">
        <div className="flex items-center justify-between">
          <span className="font-medium text-brand-dark">{r.employee_name}</span>
          <span className="text-sm text-brand-dark">
            {r.type === "late_arrival"
              ? `${formatDate(r.start_date)}${r.arrival_time ? ` at ${r.arrival_time.slice(0, 5)}` : ""}`
              : `${TYPE_LABEL[r.type]}: ${formatDate(r.start_date)} – ${formatDate(r.end_date)}`}
          </span>
        </div>
        {r.notes && <p className="mt-1 text-sm text-brand">{r.notes}</p>}
        <div className="mt-3 flex gap-2">
          <button
            onClick={() => decide(r.id, "approved")}
            disabled={busyId === r.id}
            className="flex-1 rounded-lg bg-brand-dark px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Approve
          </button>
          <button
            onClick={() => decide(r.id, "denied")}
            disabled={busyId === r.id}
            className="flex-1 rounded-lg border border-brand-muted px-3 py-2 text-sm font-medium text-brand-dark disabled:opacity-50"
          >
            Deny
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-8">
      <Link href="/dashboard" className="text-brand underline">
        ← Dashboard
      </Link>

      <h1 className="text-2xl font-bold text-brand-dark">
        {data?.scope === "admin" ? "All teams" : "My team"}
      </h1>

      {error && <p className="text-red-600">{error}</p>}
      {!error && !data && <p className="text-brand-dark">Loading…</p>}

      {data && (
        <>
          <div className="flex flex-col gap-2">
            <p className="font-medium text-brand-dark">Clocked-in status (last 14 days)</p>
            <TeamStatusTable rows={data.teamStatus} />
          </div>

          {data.pendingLateArrivalRequests.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="font-medium text-brand-dark">Pending late-arrival requests</p>
              <div className="flex flex-col gap-3">
                {data.pendingLateArrivalRequests.map(renderPendingCard)}
              </div>
            </div>
          )}

          {data.pendingDirectorRequests.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="font-medium text-brand-dark">Pending requests from directors/admins</p>
              <div className="flex flex-col gap-3">
                {data.pendingDirectorRequests.map(renderPendingCard)}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <p className="font-medium text-brand-dark">Approved time off</p>
            {data.approvedRequests.length === 0 && (
              <p className="text-center text-brand">No approved time off yet.</p>
            )}
            <div className="flex flex-col gap-3">
              {data.approvedRequests.map((r) => (
                <div key={r.id} className="rounded-lg border border-brand-muted px-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-brand-dark">{r.employee_name}</span>
                    <span className="text-sm text-brand-dark">{TYPE_LABEL[r.type]}</span>
                  </div>
                  <p className="text-sm text-brand-dark">
                    {r.type === "late_arrival"
                      ? `${formatDate(r.start_date)}${r.arrival_time ? ` at ${r.arrival_time.slice(0, 5)}` : ""}`
                      : `${formatDate(r.start_date)} – ${formatDate(r.end_date)}`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
