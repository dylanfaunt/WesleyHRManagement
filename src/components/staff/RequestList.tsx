import type { TimeOffRequestRow } from "@/lib/types";

const TYPE_LABEL: Record<TimeOffRequestRow["type"], string> = {
  personal: "Personal",
  sick: "Sick",
  late_arrival: "Late arrival",
};

const STATUS_STYLE: Record<TimeOffRequestRow["status"], string> = {
  pending: "bg-brand-muted text-brand-dark",
  approved: "bg-green-100 text-green-800",
  denied: "bg-red-100 text-red-800",
};

function formatDate(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function RequestList({ requests }: { requests: TimeOffRequestRow[] }) {
  if (requests.length === 0) {
    return <p className="text-center text-brand">No requests yet.</p>;
  }

  return (
    <div className="flex w-full flex-col gap-3">
      {requests.map((r) => (
        <div key={r.id} className="rounded-lg border border-brand-muted px-4 py-3">
          <div className="flex items-center justify-between">
            <span className="font-medium text-brand-dark">{TYPE_LABEL[r.type]}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS_STYLE[r.status]}`}
            >
              {r.status}
            </span>
          </div>
          <p className="text-sm text-brand-dark">
            {r.type === "late_arrival"
              ? `${formatDate(r.start_date)}${r.arrival_time ? ` at ${r.arrival_time.slice(0, 5)}` : ""}`
              : `${formatDate(r.start_date)} – ${formatDate(r.end_date)}`}
          </p>
          {r.notes && <p className="mt-1 text-sm text-brand">{r.notes}</p>}
        </div>
      ))}
    </div>
  );
}
