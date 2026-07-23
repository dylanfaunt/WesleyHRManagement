"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AllHoursTable, type AllHoursRow } from "@/components/admin/AllHoursTable";

export default function AdminHoursPage() {
  const [rows, setRows] = useState<AllHoursRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    fetch("/api/hours/all")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load hours");
        return res.json();
      })
      .then((data) => {
        if (!ignore) setRows(data.employees);
      })
      .catch(() => {
        if (!ignore) setError("Couldn't load hours. Reload to try again.");
      });

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-8">
      <Link href="/admin" className="text-brand underline">
        ← Admin
      </Link>

      <h1 className="text-2xl font-bold text-brand-dark">All hours (last 14 days)</h1>

      {error && <p className="text-red-600">{error}</p>}
      {!error && !rows && <p className="text-brand-dark">Loading…</p>}
      {rows && <AllHoursTable rows={rows} />}
    </div>
  );
}
