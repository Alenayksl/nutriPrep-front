import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

// One look for every form control: 44px tall, 12px radius, hairline border, black focus ring.
export const controlClass = (invalid = false, extra = "") =>
  `w-full min-h-11 rounded-default border bg-surface px-gutter-md text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary ${
    invalid ? "border-error" : "border-outline-variant"
  } ${extra}`;

interface FieldProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode;
  className?: string;
}

/** Label + control + hint/error, wired together with ids for screen readers. */
export function Field({ label, hint, error, children, className = "" }: FieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={`flex flex-col gap-gutter-xs ${className}`}>
      <label htmlFor={id} className="font-label text-label-lg text-on-surface">
        {label}
      </label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": describedBy })}
      {error ? (
        <p id={`${id}-error`} className="text-label-md text-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-label-md text-on-surface-variant">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function TextInput({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={controlClass(!!props["aria-invalid"], className)} {...props} />;
}

export function Select({ className = "", ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={controlClass(!!props["aria-invalid"], `pr-10 ${className}`)} {...props} />;
}

export function TextArea({ className = "", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={controlClass(!!props["aria-invalid"], `py-gutter-sm ${className}`)} {...props} />;
}

/** Number input with a unit suffix inside the field (e.g. "kcal", "g"). */
export function UnitInput({ unit, className = "", ...props }: InputHTMLAttributes<HTMLInputElement> & { unit: string }) {
  return (
    <div className="relative">
      <input type="number" className={controlClass(!!props["aria-invalid"], `pr-12 tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${className}`)} {...props} />
      <span className="pointer-events-none absolute inset-y-0 right-gutter-md flex items-center font-mono text-mono-sm text-on-surface-variant">
        {unit}
      </span>
    </div>
  );
}

/** Pill toggle switch (checkbox semantics). */
export function Toggle({
  checked,
  onChange,
  label,
  id,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  id?: string;
}) {
  return (
    <label htmlFor={id} className="inline-flex min-h-11 cursor-pointer items-center gap-gutter-sm">
      <input id={id} type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden="true"
        className="relative h-6 w-11 shrink-0 rounded-full bg-surface-container-highest transition-colors duration-[120ms] peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-surface after:shadow after:transition-transform after:duration-[180ms] after:ease-bounce peer-checked:after:translate-x-5"
      />
      <span className="text-body-md text-on-surface">{label}</span>
    </label>
  );
}
