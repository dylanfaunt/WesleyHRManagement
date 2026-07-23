"use client";

import { useEffect, useState } from "react";
import { EmployeePicker } from "@/components/shared/EmployeePicker";
import { PinPad } from "@/components/shared/PinPad";
import { ClockStatusCard } from "@/components/kiosk/ClockStatusCard";
import type { EmployeeListItem } from "@/lib/types";

type Step =
  | "loading"
  | "search"
  | "setup-choose"
  | "setup-confirm"
  | "pin-entry"
  | "result";

interface ClockResult {
  employeeName: string;
  eventType: "clock_in" | "clock_out";
  occurredAt: string;
}

const RESULT_DISPLAY_MS = 4000;

export default function KioskPage() {
  const [step, setStep] = useState<Step>("loading");
  const [employees, setEmployees] = useState<EmployeeListItem[]>([]);
  const [selected, setSelected] = useState<EmployeeListItem | null>(null);
  const [firstPin, setFirstPin] = useState<string>("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [result, setResult] = useState<ClockResult | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  // Fetches the employee list on mount and whenever refreshToken changes
  // (bumped by returnToSearch()). Kept as a self-contained effect rather than
  // calling a shared callback, per React's guidance on effects vs event handlers.
  useEffect(() => {
    let ignore = false;

    fetch("/api/kiosk/employees")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load employees");
        return res.json();
      })
      .then((data) => {
        if (ignore) return;
        setEmployees(data.employees);
        setLoadError(null);
        setStep("search");
      })
      .catch(() => {
        if (ignore) return;
        setLoadError("Couldn't load the employee list. Pull to refresh or reload the page.");
      });

    return () => {
      ignore = true;
    };
  }, [refreshToken]);

  function returnToSearch() {
    setSelected(null);
    setFirstPin("");
    setPinError(null);
    setResult(null);
    setStep("loading");
    setRefreshToken((t) => t + 1);
  }

  function handleSelect(employee: EmployeeListItem) {
    setSelected(employee);
    setPinError(null);
    setStep(employee.needsSetup ? "setup-choose" : "pin-entry");
  }

  async function submitClock(employeeId: string, pin: string) {
    const res = await fetch("/api/kiosk/clock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employee_id: employeeId, pin }),
    });
    const data = await res.json();

    if (!res.ok) {
      setPinError(data.message || "Something went wrong");
      setResetSignal((s) => s + 1);
      return;
    }

    setResult({
      employeeName: data.employee_name,
      eventType: data.event_type,
      occurredAt: data.occurred_at,
    });
    setStep("result");
    setTimeout(returnToSearch, RESULT_DISPLAY_MS);
  }

  async function handlePinEntry(pin: string) {
    if (!selected) return;
    setPinError(null);
    await submitClock(selected.id, pin);
  }

  function handleChoosePin(pin: string) {
    setFirstPin(pin);
    setPinError(null);
    setStep("setup-confirm");
  }

  async function handleConfirmPin(pin: string) {
    if (!selected) return;

    if (pin !== firstPin) {
      setPinError("PINs didn't match — let's try again");
      setFirstPin("");
      setResetSignal((s) => s + 1);
      setStep("setup-choose");
      return;
    }

    const res = await fetch("/api/kiosk/set-pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employee_id: selected.id, pin, confirmPin: pin }),
    });
    const data = await res.json();

    if (!res.ok) {
      setPinError(data.error || "Something went wrong");
      setFirstPin("");
      setResetSignal((s) => s + 1);
      setStep("setup-choose");
      return;
    }

    await submitClock(selected.id, pin);
  }

  if (step === "loading") {
    return <p className="text-lg text-brand-dark">Loading…</p>;
  }

  if (loadError) {
    return <p className="text-lg text-red-600">{loadError}</p>;
  }

  return (
    <div className="flex w-full flex-col items-center gap-8">
      <h1 className="text-3xl font-bold text-brand-dark">Wesley Time Clock</h1>

      {step === "search" && (
        <EmployeePicker employees={employees} onSelect={handleSelect} />
      )}

      {step === "setup-choose" && selected && (
        <>
          <PinPad
            key={resetSignal}
            label={`Welcome, ${selected.full_name.split(" ")[0]}! Choose a 4-digit PIN`}
            onComplete={handleChoosePin}
            error={pinError}
          />
          <button onClick={returnToSearch} className="text-brand underline">
            Not you?
          </button>
        </>
      )}

      {step === "setup-confirm" && selected && (
        <>
          <PinPad key={resetSignal} label="Confirm your PIN" onComplete={handleConfirmPin} error={pinError} />
          <button onClick={returnToSearch} className="text-brand underline">
            Not you?
          </button>
        </>
      )}

      {step === "pin-entry" && selected && (
        <>
          <PinPad
            key={resetSignal}
            label={`Enter PIN for ${selected.full_name}`}
            onComplete={handlePinEntry}
            error={pinError}
          />
          <button onClick={returnToSearch} className="text-brand underline">
            Not you?
          </button>
        </>
      )}

      {step === "result" && result && (
        <ClockStatusCard
          employeeName={result.employeeName}
          eventType={result.eventType}
          occurredAt={result.occurredAt}
        />
      )}
    </div>
  );
}
