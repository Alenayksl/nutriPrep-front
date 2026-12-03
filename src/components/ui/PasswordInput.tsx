import { useState, type InputHTMLAttributes } from "react";
import { EyeIcon, EyeOffIcon } from "../icons";
import { controlClass } from "./Field";

/** Password field with a show/hide toggle inside the control. */
export function PasswordInput({ className = "", ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        type={visible ? "text" : "password"}
        className={controlClass(!!props["aria-invalid"], `pr-12 ${className}`)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-1 my-auto flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition-colors duration-[120ms] hover:bg-surface-container hover:text-on-surface"
      >
        {visible ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
      </button>
    </div>
  );
}

export type Strength = { label: "Weak" | "Good" | "Strong"; percent: number };

/** Rough strength guide: length plus a bonus for mixing letters, digits and symbols. */
export function passwordStrength(password: string): Strength | null {
  if (!password) return null;
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length;
  const score = password.length + variety * 2;
  if (password.length < 8 || score < 12) return { label: "Weak", percent: 30 };
  if (score < 18) return { label: "Good", percent: 60 };
  return { label: "Strong", percent: 90 };
}

export function StrengthMeter({ password, id }: { password: string; id?: string }) {
  const strength = passwordStrength(password);
  const fill = strength?.label === "Weak" ? "bg-error" : strength?.label === "Good" ? "bg-macro-carbs" : "bg-success";
  return (
    <div id={id} className="flex items-center gap-gutter-sm" aria-live="polite">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-container" aria-hidden="true">
        <div
          className={`h-full rounded-full transition-[width,background-color] duration-[240ms] ease-state-change ${fill}`}
          style={{ width: `${strength?.percent ?? 0}%` }}
        />
      </div>
      <span className="w-12 text-right font-label text-label-sm text-on-surface-variant">
        {strength ? <><span className="sr-only">Password strength: </span>{strength.label}</> : ""}
      </span>
    </div>
  );
}
