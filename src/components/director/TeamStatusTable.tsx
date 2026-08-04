export interface TeamStatusRow {
  employee_id: string;
  full_name: string;
  totalHours: number;
  openSession: { since: string } | null;
  hasAnomalies: boolean;
}

export function TeamStatusTable({ rows }: { rows: TeamStatusRow[] }) {
  if (rows.length === 0) {
    return <p className="text-center text-brand">No one on your team yet.</p>;
  }

  return (
    <div className="flex w-full flex-col divide-y divide-brand-muted rounded-lg border border-brand-muted">
      {rows.map((row) => (
        <div key={row.employee_id} className="flex items-center justify-between px-4 py-3">
          <div className="flex flex-col">
            <span className="text-brand-dark">{row.full_name}</span>
            {row.openSession && (
              <span className="text-xs text-brand">Currently clocked in</span>
            )}
            {!row.openSession && row.totalHours === 0 && (
              <span className="text-xs text-red-600">No hours in the last 14 days</span>
            )}
          </div>
          <span className="font-medium text-brand-dark">{row.totalHours}h</span>
        </div>
      ))}
    </div>
  );
}
