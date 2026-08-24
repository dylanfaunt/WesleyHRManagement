"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function AdminHomePage() {
  const [unresolvedCount, setUnresolvedCount] = useState<number | null>(null);
  const [missedClockOutCount, setMissedClockOutCount] = useState<number | null>(null);
  const [pendingCount, setPendingCount] = useState<number | null>(null);

  useEffect(() => {
    let ignore = false;

    fetch("/api/no-shows")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore && data) setUnresolvedCount(data.flags.length);
      })
      .catch(() => {
        // Non-critical banner — fail silently rather than blocking the page.
      });

    fetch("/api/missed-clock-outs")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore && data) setMissedClockOutCount(data.flags.length);
      })
      .catch(() => {
        // Non-critical banner — fail silently rather than blocking the page.
      });

    fetch("/api/pto?scope=all&status=pending")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore && data) setPendingCount(data.requests.length);
      })
      .catch(() => {
        // Non-critical banner — fail silently rather than blocking the page.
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

      <h1 className="text-2xl font-bold text-brand-dark">Admin</h1>

      {pendingCount !== null && pendingCount > 0 && (
        <Link
          href="/admin/requests"
          className="rounded-lg bg-brand-muted px-4 py-3 font-medium text-brand-dark"
        >
          {`${pendingCount} pending time-off request${pendingCount === 1 ? "" : "s"} — review →`}
        </Link>
      )}

      {unresolvedCount !== null && unresolvedCount > 0 && (
        <Link
          href="/admin/no-shows"
          className="rounded-lg bg-red-50 px-4 py-3 font-medium text-red-800"
        >
          {`${unresolvedCount} unresolved no-show${unresolvedCount === 1 ? "" : "s"} — review →`}
        </Link>
      )}

      {missedClockOutCount !== null && missedClockOutCount > 0 && (
        <Link
          href="/admin/missed-clock-outs"
          className="rounded-lg bg-red-50 px-4 py-3 font-medium text-red-800"
        >
          {`${missedClockOutCount} unresolved missed clock-out${missedClockOutCount === 1 ? "" : "s"} — review →`}
        </Link>
      )}

      <div className="flex flex-col gap-3">
        <Link
          href="/admin/requests"
          className="rounded-lg border border-brand-muted px-4 py-4 text-center font-medium text-brand-dark"
        >
          Pending requests
        </Link>
        <Link
          href="/admin/hours"
          className="rounded-lg border border-brand-muted px-4 py-4 text-center font-medium text-brand-dark"
        >
          All hours
        </Link>
        <Link
          href="/admin/no-shows"
          className="rounded-lg border border-brand-muted px-4 py-4 text-center font-medium text-brand-dark"
        >
          No-shows
        </Link>
        <Link
          href="/admin/missed-clock-outs"
          className="rounded-lg border border-brand-muted px-4 py-4 text-center font-medium text-brand-dark"
        >
          Missed clock-outs
        </Link>
        <Link
          href="/admin/employees"
          className="rounded-lg border border-brand-muted px-4 py-4 text-center font-medium text-brand-dark"
        >
          Manage employees
        </Link>
        <Link
          href="/admin/ministry-areas"
          className="rounded-lg border border-brand-muted px-4 py-4 text-center font-medium text-brand-dark"
        >
          Ministry areas
        </Link>
        <Link
          href="/director"
          className="rounded-lg border border-brand-muted px-4 py-4 text-center font-medium text-brand-dark"
        >
          Director view (all teams)
        </Link>
        <Link
          href="/admin/schedule"
          className="rounded-lg border border-brand-muted px-4 py-4 text-center font-medium text-brand-dark"
        >
          Schedule &amp; holidays
        </Link>
      </div>
    </div>
  );
}
