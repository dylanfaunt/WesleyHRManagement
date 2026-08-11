"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RequestForm, type RequestFormValues } from "@/components/staff/RequestForm";
import type { EmployeeRole } from "@/lib/types";

export default function NewRequestPage() {
  const [role, setRole] = useState<EmployeeRole | null>(null);

  useEffect(() => {
    let ignore = false;

    fetch("/api/employees/me/hours")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore && data) setRole(data.employee.role);
      })
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, []);

  async function handleSubmit(values: RequestFormValues): Promise<string | null> {
    const res = await fetch("/api/pto/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return data.error || "Something went wrong";
    }

    window.location.href = "/requests";
    return null;
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-8">
      <Link href="/requests" className="text-brand underline">
        ← Requests
      </Link>

      <h1 className="text-2xl font-bold text-brand-dark">New request</h1>

      {role ? (
        <RequestForm role={role} onSubmit={handleSubmit} />
      ) : (
        <p className="text-brand-dark">Loading…</p>
      )}
    </div>
  );
}
