"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BalanceCards } from "@/components/staff/BalanceCards";
import { HoursTable } from "@/components/staff/HoursTable";
import { PushNotificationPrompt } from "@/components/staff/PushNotificationPrompt";
import type { DaySummary } from "@/lib/hours/calculate";
import type { EmployeeRole } from "@/lib/types";

interface DashboardData {
  employee: {
    full_name: string;
    role: EmployeeRole;
    personal_balance_days: number;
    sick_balance_days: number;
  };
  hours: {
    days: DaySummary[];
    totalHours: number;
    openSession: { since: string } | null;
  };
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let ignore = false;

    fetch("/api/employees/me/hours")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load dashboard");
        return res.json();
      })
      .then((json) => {
        if (!ignore) setData(json);
      })
      .catch(() => {
        if (!ignore) setError("Couldn't load your dashboard. Reload to try again.");
      });

    return () => {
      ignore = true;
    };
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 text-center">
        <p className="text-lg text-red-600">{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="text-lg text-brand-dark">Loading…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-brand-dark">{data.employee.full_name}</h1>
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="text-sm text-brand underline disabled:opacity-50"
        >
          Log out
        </button>
      </div>

      <PushNotificationPrompt />

      <BalanceCards
        personalBalanceDays={data.employee.personal_balance_days}
        sickBalanceDays={data.employee.sick_balance_days}
      />

      <HoursTable
        days={data.hours.days}
        totalHours={data.hours.totalHours}
        openSince={data.hours.openSession?.since ?? null}
      />

      <div className="flex flex-col gap-2">
        <Link
          href="/requests"
          className="rounded-lg border border-brand-muted px-4 py-3 text-center font-medium text-brand-dark"
        >
          Time off requests
        </Link>
        {(data.employee.role === "director" || data.employee.role === "admin") && (
          <Link
            href="/director"
            className="rounded-lg border border-brand-muted px-4 py-3 text-center font-medium text-brand-dark"
          >
            My team
          </Link>
        )}
        {data.employee.role === "admin" && (
          <Link
            href="/admin"
            className="rounded-lg border border-brand-muted px-4 py-3 text-center font-medium text-brand-dark"
          >
            Admin
          </Link>
        )}
      </div>
    </div>
  );
}
