import "server-only";
import bcrypt from "bcryptjs";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import type { EmployeeRow } from "@/lib/types";

const PIN_PATTERN = /^\d{4}$/;
const SALT_ROUNDS = 10;

export function isValidPinFormat(pin: string): boolean {
  return PIN_PATTERN.test(pin);
}

export async function hashPin(pin: string): Promise<string> {
  return bcrypt.hash(pin, SALT_ROUNDS);
}

export async function verifyPin(pin: string, pinHash: string): Promise<boolean> {
  return bcrypt.compare(pin, pinHash);
}

/**
 * Finds which active employee a PIN belongs to. No reverse index is
 * possible (bcrypt salts the same PIN differently every time), so this
 * bcrypt-compares against every active employee with a PIN set — roughly
 * 50-100ms each, sequential. Fine for a walk-up kiosk at church-staff scale.
 */
export async function findEmployeeByPin(pin: string): Promise<EmployeeRow | null> {
  const candidates = await employeeRepository.findActiveWithPin();
  for (const employee of candidates) {
    if (employee.pin_hash && (await verifyPin(pin, employee.pin_hash))) {
      return employee;
    }
  }
  return null;
}

/** True if any other active employee already has this PIN. */
export async function isPinTaken(pin: string, excludeEmployeeId?: string): Promise<boolean> {
  const candidates = await employeeRepository.findActiveWithPin();
  for (const employee of candidates) {
    if (employee.id === excludeEmployeeId) continue;
    if (employee.pin_hash && (await verifyPin(pin, employee.pin_hash))) {
      return true;
    }
  }
  return false;
}
