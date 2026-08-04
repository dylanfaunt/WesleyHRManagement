"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TeamStatusTable, type TeamStatusRow } from "@/components/director/TeamStatusTable";
import type { TimeOffRequestRow } from "@/lib/types";

type ApprovedRequest = TimeOffRequestRow & { employee_name: string };

interface OverviewData {
  scope: "director" | "admin";
  approvedRequests: ApprovedRequest[];
  teamStatus: TeamStatusRow[];
}

const TYPE_LABEL: Record<TimeOffRequestRow["type"], string> = {
  personal: "Personal",
  sick: "Sick",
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

  useEffect(() => {
    let ignore = false;

    fetch("/api/director/overview")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load");
        return res.json();
      })
      .then((json) => {
        if (!ignore) setData(json);
      })
      .catch(() => {
        if (!ignore) setError("Couldn't load your team. Reload to try again.");
      });

    return () => {
      ignore = true;
    };
  }, []);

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
                    {formatDate(r.start_date)} – {formatDate(r.end_date)}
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
