import Link from "next/link";
import type { EmployeeRow } from "@/lib/types";

type AdminEmployee = Omit<EmployeeRow, "pin_hash" | "pin">;

export function EmployeeTable({ employees }: { employees: AdminEmployee[] }) {
  if (employees.length === 0) {
    return <p className="text-center text-brand">No employees yet.</p>;
  }

  return (
    <div className="flex w-full flex-col divide-y divide-brand-muted rounded-lg border border-brand-muted">
      {employees.map((employee) => (
        <Link
          key={employee.id}
          href={`/admin/employees/${employee.id}`}
          className="flex items-center justify-between px-4 py-3"
        >
          <span className="text-brand-dark">{employee.full_name}</span>
          <span className="text-sm text-brand">
            {employee.role}
            {!employee.active && " · inactive"}
          </span>
        </Link>
      ))}
    </div>
  );
}
