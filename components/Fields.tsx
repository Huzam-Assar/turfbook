"use client";
// Member 1: form fields that show their own error message
import { useState } from "react";
import { passwordChecks } from "@/lib/validate";

type Props = React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string };

export function Field({ label, error, ...input }: Props) {
  return (
    <label className="label">
      {label}
      <input className="input" aria-invalid={!!error} {...input} />
      {error && <span className="hint">{error}</span>}
    </label>
  );
}

export function PasswordField({ label, error, strength, value, ...input }: Props & { strength?: boolean; value: string }) {
  const [visible, setVisible] = useState(false);
  const passed = passwordChecks.filter((c) => c.test(value)).length;

  return (
    <div className="space-y-1.5">
      <label className="label">
        {label}
        <span className="relative">
          <input className="input pr-16" aria-invalid={!!error} type={visible ? "text" : "password"} value={value} maxLength={72} {...input} />
          <button type="button" onClick={() => setVisible(!visible)} className="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-bold text-emerald-700">
            {visible ? "Hide" : "Show"}
          </button>
        </span>
      </label>
      {error && <p className="hint">{error}</p>}
      {strength && (
        <>
          <div className="flex gap-1" aria-hidden>
            {passwordChecks.map((c, i) => (
              <span key={c.label} className={`h-1.5 flex-1 rounded-full ${i < passed ? (passed === 4 ? "bg-emerald-500" : "bg-amber-400") : "bg-slate-200"}`} />
            ))}
          </div>
          <ul className="grid grid-cols-2 gap-x-2 text-xs">
            {passwordChecks.map((c) => (
              <li key={c.label} className={c.test(value) ? "text-emerald-700" : "text-slate-500"}>{c.test(value) ? "✓" : "○"} {c.label}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** Keeps only digits, at most 11: letters cannot even be typed. */
export const digitsOnly = (value: string) => value.replace(/\D/g, "").slice(0, 11);
