"use client";

import { useState } from "react";
import type { TimeOffRequestRow } from "@/lib/types";

export type AdminTimeOffRequest = TimeOffRequestRow & { employee_name: string };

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

interface ApprovalQueueProps {
  requests: AdminTimeOffRequest[];
  onDecide: (id: string, decision: "approved" | "denied") => Promise<void>;
}

export function ApprovalQueue({ requests, onDecide }: ApprovalQueueProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  if (requests.length === 0) {
    return <p className="text-center text-brand">No pending requests.</p>;
  }

  async function decide(id: string, decision: "approved" | "denied") {
    setBusyId(id);
    await onDecide(id, decision);
    setBusyId(null);
  }

  return (
    <div className="flex w-full flex-col gap-3">
      {requests.map((r) => (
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
      ))}
    </div>
  );
}
