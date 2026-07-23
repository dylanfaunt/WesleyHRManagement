"use client";

import type { EmployeeListItem } from "@/lib/types";

interface EmployeePickerProps {
  employees: EmployeeListItem[];
  onSelect: (employee: EmployeeListItem) => void;
}

export function EmployeePicker({ employees, onSelect }: EmployeePickerProps) {
  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const employee = employees.find((emp) => emp.id === e.target.value);
    if (employee) onSelect(employee);
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <select
        defaultValue=""
        onChange={handleChange}
        className="w-full rounded-lg border border-brand-muted bg-white px-4 py-4 text-lg text-brand-dark focus:outline-none focus:ring-2 focus:ring-brand"
      >
        <option value="" disabled>
          Select your name…
        </option>
        {employees.map((employee) => (
          <option key={employee.id} value={employee.id}>
            {employee.full_name}
            {employee.needsSetup ? " (new — set up PIN)" : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
