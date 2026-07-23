"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RequestList } from "@/components/staff/RequestList";
import type { TimeOffRequestRow } from "@/lib/types";

export default function RequestsPage() {
  const [requests, setRequests] = useState<TimeOffRequestRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    fetch("/api/pto")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load requests");
        return res.json();
      })
      .then((data) => {
        if (!ignore) setRequests(data.requests);
      })
      .catch(() => {
        if (!ignore) setError("Couldn't load your requests. Reload to try again.");
      });

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-8">
      <div className="flex items-center justify-between">
        <Link href="/dashboard" className="text-brand underline">
          ← Dashboard
        </Link>
        <Link
          href="/requests/new"
          className="rounded-lg bg-brand-dark px-4 py-2 font-medium text-white"
        >
          New request
        </Link>
      </div>

      <h1 className="text-2xl font-bold text-brand-dark">Time off requests</h1>

      {error && <p className="text-red-600">{error}</p>}
      {!error && !requests && <p className="text-brand-dark">Loading…</p>}
      {requests && <RequestList requests={requests} />}
    </div>
  );
}
