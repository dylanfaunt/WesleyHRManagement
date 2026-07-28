"use client";

import { useEffect, useState } from "react";
import { EmployeePicker } from "@/components/shared/EmployeePicker";
import { PinPad } from "@/components/shared/PinPad";
import type { EmployeeListItem } from "@/lib/types";

type Step = "loading" | "search" | "setup-choose" | "setup-confirm" | "pin-entry";

export default function LoginPage() {
  const [step, setStep] = useState<Step>("loading");
  const [employees, setEmployees] = useState<EmployeeListItem[]>([]);
  const [selected, setSelected] = useState<EmployeeListItem | null>(null);
  const [firstPin, setFirstPin] = useState<string>("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let ignore = false;

    fetch("/api/auth/employees")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load employees");
        return res.json();
      })
      .then((data) => {
        if (ignore) return;
        setEmployees(data.employees);
        setStep("search");
      })
      .catch(() => {
        if (ignore) return;
        setLoadError("Couldn't load the employee list. Reload the page to try again.");
      });

    return () => {
      ignore = true;
    };
  }, []);

  function returnToSearch() {
    setSelected(null);
    setFirstPin("");
    setPinError(null);
    setStep("search");
  }

  function handleSelect(employee: EmployeeListItem) {
    setSelected(employee);
    setPinError(null);
    setStep(employee.needsSetup ? "setup-choose" : "pin-entry");
  }

  async function handlePinEntry(pin: string) {
    if (!selected) return;
    setSubmitting(true);
    setPinError(null);

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employee_id: selected.id, pin }),
    });
    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setPinError(data.message || "Something went wrong");
      setResetSignal((s) => s + 1);
      return;
    }

    window.location.href = "/dashboard";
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

    setSubmitting(true);
    const res = await fetch("/api/auth/set-pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employee_id: selected.id, pin, confirmPin: pin }),
    });
    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setPinError(data.error || "Something went wrong");
      setFirstPin("");
      setResetSignal((s) => s + 1);
      setStep("setup-choose");
      return;
    }

    window.location.href = "/dashboard";
  }

  if (step === "loading") {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="text-lg text-brand-dark">Loading…</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 text-center">
        <p className="text-lg text-red-600">{loadError}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-10">
      <h1 className="text-3xl font-bold text-brand-dark">Wesley Employee HR Page</h1>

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
            disabled={submitting}
          />
          <button onClick={returnToSearch} className="text-brand underline">
            Not you?
          </button>
        </>
      )}

      {step === "setup-confirm" && selected && (
        <>
          <PinPad
            key={resetSignal}
            label="Confirm your PIN"
            onComplete={handleConfirmPin}
            error={pinError}
            disabled={submitting}
          />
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
            disabled={submitting}
          />
          <button onClick={returnToSearch} className="text-brand underline">
            Not you?
          </button>
        </>
      )}
    </div>
  );
}
