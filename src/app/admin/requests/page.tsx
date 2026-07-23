"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ApprovalQueue, type AdminTimeOffRequest } from "@/components/admin/ApprovalQueue";

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState<AdminTimeOffRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load() {
    fetch("/api/pto?scope=all&status=pending")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load requests");
        return res.json();
      })
      .then((data) => setRequests(data.requests))
      .catch(() => setError("Couldn't load requests. Reload to try again."));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDecide(id: string, decision: "approved" | "denied") {
    const res = await fetch(`/api/pto/${id}/decision`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    });
    if (res.ok) {
      load();
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-8">
      <Link href="/admin" className="text-brand underline">
        ← Admin
      </Link>

      <h1 className="text-2xl font-bold text-brand-dark">Pending requests</h1>

      {error && <p className="text-red-600">{error}</p>}
      {!error && !requests && <p className="text-brand-dark">Loading…</p>}
      {requests && <ApprovalQueue requests={requests} onDecide={handleDecide} />}
    </div>
  );
}
