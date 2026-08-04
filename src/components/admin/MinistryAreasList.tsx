"use client";

import { useState } from "react";
import type { MinistryAreaRow } from "@/lib/types";

interface MinistryAreasListProps {
  areas: MinistryAreaRow[];
  onAdd: (name: string) => Promise<void>;
  onRename: (id: string, name: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}

export function MinistryAreasList({ areas, onAdd, onRename, onRemove }: MinistryAreasListProps) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleAdd() {
    if (!newName.trim()) return;
    setBusy(true);
    await onAdd(newName.trim());
    setBusy(false);
    setNewName("");
  }

  async function handleSaveRename(id: string) {
    if (!editValue.trim()) return;
    setBusy(true);
    await onRename(id, editValue.trim());
    setBusy(false);
    setEditingId(null);
  }

  async function handleRemove(id: string, name: string) {
    const confirmed = window.confirm(
      `Remove "${name}"? This also removes it from any employee currently assigned to it.`
    );
    if (!confirmed) return;
    setBusy(true);
    await onRemove(id);
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-brand-muted px-4 py-3">
      <p className="font-medium text-brand-dark">Ministry areas</p>

      {areas.length === 0 && <p className="text-sm text-brand">No ministry areas yet.</p>}

      <div className="flex flex-col divide-y divide-brand-muted">
        {areas.map((area) => (
          <div key={area.id} className="flex items-center justify-between gap-2 py-2">
            {editingId === area.id ? (
              <>
                <input
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  className="flex-1 rounded-lg border border-brand-muted px-2 py-1 text-brand-dark"
                />
                <button
                  disabled={busy}
                  onClick={() => handleSaveRename(area.id)}
                  className="text-sm text-brand underline"
                >
                  Save
                </button>
                <button onClick={() => setEditingId(null)} className="text-sm text-brand-dark underline">
                  Cancel
                </button>
              </>
            ) : (
              <>
                <span className="text-brand-dark">{area.name}</span>
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setEditingId(area.id);
                      setEditValue(area.name);
                    }}
                    className="text-sm text-brand underline"
                  >
                    Rename
                  </button>
                  <button
                    onClick={() => handleRemove(area.id, area.name)}
                    className="text-sm text-red-600 underline"
                  >
                    Remove
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="flex gap-2 border-t border-brand-muted pt-3">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New ministry area name"
          className="flex-1 rounded-lg border border-brand-muted px-3 py-2 text-brand-dark"
        />
        <button
          disabled={busy || !newName.trim()}
          onClick={handleAdd}
          className="rounded-lg bg-brand-dark px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Add
        </button>
      </div>
    </div>
  );
}
