"use client";

import { useState } from "react";
import { PinPad } from "@/components/shared/PinPad";
import { ClockStatusCard } from "@/components/kiosk/ClockStatusCard";

type Step = "pin-entry" | "action-choice" | "result";

interface MatchedEmployee {
  employee_id: string;
  full_name: string;
  status: "clocked_in" | "clocked_out";
  since: string | null;
  pin: string; // held only long enough to submit the chosen action
}

interface ClockResult {
  employeeName: string;
  eventType: "clock_in" | "clock_out";
  occurredAt: string;
}

const RESULT_DISPLAY_MS = 4000;

function formatSince(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function KioskPage() {
  const [step, setStep] = useState<Step>("pin-entry");
  const [matched, setMatched] = useState<MatchedEmployee | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [result, setResult] = useState<ClockResult | null>(null);
  const [busy, setBusy] = useState(false);

  function returnToPinEntry() {
    setMatched(null);
    setPinError(null);
    setResult(null);
    setStep("pin-entry");
    setResetSignal((s) => s + 1);
  }

  async function handlePinEntry(pin: string) {
    setBusy(true);
    setPinError(null);

    const res = await fetch("/api/kiosk/find-and-status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    const data = await res.json();
    setBusy(false);

    if (!res.ok) {
      setPinError(data.message || "PIN not recognized");
      setResetSignal((s) => s + 1);
      return;
    }

    setMatched({
      employee_id: data.employee_id,
      full_name: data.full_name,
      status: data.status,
      since: data.since,
      pin,
    });
    setStep("action-choice");
  }

  async function handleChooseAction(eventType: "clock_in" | "clock_out") {
    if (!matched) return;
    setBusy(true);

    const res = await fetch("/api/kiosk/clock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employee_id: matched.employee_id,
        pin: matched.pin,
        event_type: eventType,
      }),
    });
    const data = await res.json();
    setBusy(false);

    if (!res.ok) {
      setPinError(data.message || "Something went wrong");
      setResetSignal((s) => s + 1);
      setStep("pin-entry");
      return;
    }

    setResult({
      employeeName: data.employee_name,
      eventType: data.event_type,
      occurredAt: data.occurred_at,
    });
    setStep("result");
    setTimeout(returnToPinEntry, RESULT_DISPLAY_MS);
  }

  return (
    <div className="flex w-full flex-col items-center gap-8">
      <h1 className="text-3xl font-bold text-brand-dark">Clock In/Out</h1>

      {step === "pin-entry" && (
        <PinPad
          key={resetSignal}
          label="Enter your PIN"
          onComplete={handlePinEntry}
          error={pinError}
          disabled={busy}
        />
      )}

      {step === "action-choice" && matched && (
        <div className="flex flex-col items-center gap-6">
          <div className="text-center">
            <p className="text-2xl font-bold text-brand-dark">{matched.full_name}</p>
            <p className="text-brand-dark">
              {matched.status === "clocked_in" && matched.since
                ? `Currently clocked in since ${formatSince(matched.since)}`
                : matched.since
                  ? `Currently clocked out (last: ${formatSince(matched.since)})`
                  : "No clock history yet"}
            </p>
          </div>

          <div className="flex gap-4">
            <button
              disabled={busy}
              onClick={() => handleChooseAction("clock_in")}
              className="rounded-lg bg-brand-dark px-8 py-4 text-lg font-semibold text-white disabled:opacity-50"
            >
              Clock In
            </button>
            <button
              disabled={busy}
              onClick={() => handleChooseAction("clock_out")}
              className="rounded-lg border-2 border-brand-dark px-8 py-4 text-lg font-semibold text-brand-dark disabled:opacity-50"
            >
              Clock Out
            </button>
          </div>

          <button onClick={returnToPinEntry} className="text-brand underline">
            Not you?
          </button>
        </div>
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
