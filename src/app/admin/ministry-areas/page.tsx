"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MinistryAreasList } from "@/components/admin/MinistryAreasList";
import type { MinistryAreaRow } from "@/lib/types";

export default function AdminMinistryAreasPage() {
  const [areas, setAreas] = useState<MinistryAreaRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load() {
    fetch("/api/ministry-areas")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load ministry areas");
        return res.json();
      })
      .then((data) => setAreas(data.areas))
      .catch(() => setError("Couldn't load ministry areas. Reload to try again."));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(name: string) {
    await fetch("/api/ministry-areas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    load();
  }

  async function handleRename(id: string, name: string) {
    await fetch(`/api/ministry-areas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    load();
  }

  async function handleRemove(id: string) {
    await fetch(`/api/ministry-areas/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-8">
      <Link href="/admin" className="text-brand underline">
        ← Admin
      </Link>

      <h1 className="text-2xl font-bold text-brand-dark">Ministry areas</h1>

      {error && <p className="text-red-600">{error}</p>}
      {!error && !areas && <p className="text-brand-dark">Loading…</p>}
      {areas && (
        <MinistryAreasList
          areas={areas}
          onAdd={handleAdd}
          onRename={handleRename}
          onRemove={handleRemove}
        />
      )}
    </div>
  );
}
