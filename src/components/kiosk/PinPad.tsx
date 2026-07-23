"use client";

import { useState } from "react";

const PIN_LENGTH = 4;

interface PinPadProps {
  label: string;
  onComplete: (pin: string) => void;
  error?: string | null;
  disabled?: boolean;
}

/**
 * Note: pass a `key` prop from the parent (e.g. a resetSignal counter) when you
 * need to force-clear entered digits — that remounts this component and resets
 * its state naturally, rather than reaching for an effect.
 */
export function PinPad({ label, onComplete, error, disabled }: PinPadProps) {
  const [digits, setDigits] = useState<string>("");

  function pressDigit(digit: string) {
    if (disabled) return;
    if (digits.length >= PIN_LENGTH) return;
    const next = digits + digit;
    setDigits(next);
    if (next.length === PIN_LENGTH) {
      onComplete(next);
      setDigits("");
    }
  }

  function pressBackspace() {
    if (disabled) return;
    setDigits((d) => d.slice(0, -1));
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <p className="text-lg font-medium text-brand-dark">{label}</p>

      <div className="flex gap-4" aria-label="PIN entry progress">
        {Array.from({ length: PIN_LENGTH }).map((_, i) => (
          <span
            key={i}
            className={`h-4 w-4 rounded-full border-2 border-brand-dark ${
              i < digits.length ? "bg-brand-dark" : "bg-transparent"
            }`}
          />
        ))}
      </div>

      {error && <p className="text-red-600 font-medium">{error}</p>}

      <div className="grid grid-cols-3 gap-4">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
          <button
            key={n}
            type="button"
            disabled={disabled}
            onClick={() => pressDigit(n)}
            className="h-20 w-20 rounded-full bg-brand-muted text-2xl font-semibold text-brand-dark active:bg-brand disabled:opacity-50"
          >
            {n}
          </button>
        ))}
        <div />
        <button
          type="button"
          disabled={disabled}
          onClick={() => pressDigit("0")}
          className="h-20 w-20 rounded-full bg-brand-muted text-2xl font-semibold text-brand-dark active:bg-brand disabled:opacity-50"
        >
          0
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={pressBackspace}
          className="h-20 w-20 rounded-full bg-transparent text-lg font-semibold text-brand-dark disabled:opacity-50"
        >
          ⌫
        </button>
      </div>
    </div>
  );
}
