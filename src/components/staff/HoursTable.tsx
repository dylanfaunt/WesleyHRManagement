import type { DaySummary } from "@/lib/hours/calculate";

interface HoursTableProps {
  days: DaySummary[];
  totalHours: number;
  openSince: string | null;
}

export function HoursTable({ days, totalHours, openSince }: HoursTableProps) {
  return (
    <div className="flex w-full flex-col gap-3">
      {openSince && (
        <div className="rounded-lg bg-brand-muted px-4 py-3 text-center text-brand-dark">
          Currently clocked in since{" "}
          {new Date(openSince).toLocaleString("en-US", {
            timeZone: "America/New_York",
            weekday: "short",
            hour: "numeric",
            minute: "2-digit",
          })}
        </div>
      )}

      <div className="flex items-center justify-between rounded-lg border border-brand-muted px-4 py-3">
        <span className="font-medium text-brand-dark">Total (last 14 days)</span>
        <span className="text-xl font-bold text-brand-dark">{totalHours}h</span>
      </div>

      <div className="flex flex-col divide-y divide-brand-muted rounded-lg border border-brand-muted">
        {[...days].reverse().map((day) => (
          <div key={day.date} className="flex items-center justify-between px-4 py-2">
            <span className="text-brand-dark">
              {new Date(`${day.date}T00:00:00`).toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </span>
            <span className="text-brand-dark">
              {day.hoursWorked > 0 ? `${day.hoursWorked}h` : "—"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
