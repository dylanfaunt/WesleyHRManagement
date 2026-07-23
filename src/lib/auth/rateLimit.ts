import "server-only";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import type { EmployeeRow } from "@/lib/types";

const LOCKOUT_THRESHOLD = 5;
const LOCKOUT_TIERS_MINUTES = [5, 15, 60];

/** Escalating lockout: 5 fails -> 5 min, 10 fails -> 15 min, 15+ fails -> 60 min. */
function lockoutDurationMinutes(attempts: number): number {
  const cyclesPastThreshold = Math.floor(attempts / LOCKOUT_THRESHOLD) - 1;
  const tierIndex = Math.min(
    Math.max(cyclesPastThreshold, 0),
    LOCKOUT_TIERS_MINUTES.length - 1
  );
  return LOCKOUT_TIERS_MINUTES[tierIndex];
}

export function isLockedOut(employee: Pick<EmployeeRow, "pin_locked_until">): boolean {
  if (!employee.pin_locked_until) return false;
  return new Date(employee.pin_locked_until).getTime() > Date.now();
}

/** Call after a failed PIN attempt. Persists the updated attempt count / lockout. */
export async function registerFailedAttempt(employee: EmployeeRow): Promise<void> {
  const attempts = employee.failed_pin_attempts + 1;
  let lockedUntil: string | null = null;

  if (attempts >= LOCKOUT_THRESHOLD && attempts % LOCKOUT_THRESHOLD === 0) {
    const minutes = lockoutDurationMinutes(attempts);
    lockedUntil = new Date(Date.now() + minutes * 60_000).toISOString();
  } else if (isLockedOut(employee)) {
    // still within an existing lockout window — keep it as-is
    lockedUntil = employee.pin_locked_until;
  }

  await employeeRepository.recordFailedPinAttempt(employee.id, attempts, lockedUntil);
}

/** Call after a successful PIN verification. */
export async function clearFailedAttempts(employeeId: string): Promise<void> {
  await employeeRepository.resetFailedPinAttempts(employeeId);
}
