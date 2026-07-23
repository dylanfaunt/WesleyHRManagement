import Link from "next/link";

export interface AllHoursRow {
  employee_id: string;
  full_name: string;
  totalHours: number;
  openSession: { since: string } | null;
  hasAnomalies: boolean;
}

export function AllHoursTable({ rows }: { rows: AllHoursRow[] }) {
  if (rows.length === 0) {
    return <p className="text-center text-brand">No active employees.</p>;
  }

  return (
    <div className="flex w-full flex-col divide-y divide-brand-muted rounded-lg border border-brand-muted">
      {rows.map((row) => (
        <Link
          key={row.employee_id}
          href={`/admin/employees/${row.employee_id}`}
          className="flex items-center justify-between px-4 py-3"
        >
          <div className="flex flex-col">
            <span className="text-brand-dark">{row.full_name}</span>
            {row.openSession && (
              <span className="text-xs text-brand">Currently clocked in</span>
            )}
            {row.hasAnomalies && (
              <span className="text-xs text-red-600">Needs correction</span>
            )}
          </div>
          <span className="font-medium text-brand-dark">{row.totalHours}h</span>
        </Link>
      ))}
    </div>
  );
}
