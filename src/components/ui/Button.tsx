import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { foodIcons, type FoodIconName } from "../icons";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "md" | "sm";

const base =
  "inline-flex shrink-0 items-center justify-center gap-gutter-xs rounded-full font-label text-label-lg transition duration-[120ms] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-container",
  secondary: "border border-outline-variant bg-surface text-on-surface hover:bg-surface-container",
  ghost: "text-on-surface hover:bg-surface-container",
  danger: "border border-error/30 bg-surface text-error hover:bg-error-container",
};

const sizes: Record<Size, string> = {
  md: "min-h-11 px-gutter-xl py-gutter-sm",
  sm: "min-h-9 px-gutter-md py-gutter-xs",
};

export const buttonClass = (variant: Variant = "primary", size: Size = "md", extra = "") =>
  `${base} ${variants[variant]} ${sizes[size]} ${extra}`;

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size };

export function Button({ variant, size, className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({ variant, size, className = "", ...props }: LinkProps & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

export function IconButton({ className = "", type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-on-surface transition-colors duration-[120ms] hover:bg-surface-container disabled:opacity-40 ${className}`}
      {...props}
    />
  );
}

interface ClayButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  icon: FoodIconName;
  label: ReactNode;
  pressed?: boolean;
  /** "row": icon beside label (goal filters). "stack": icon above label (meal types). */
  layout?: "row" | "stack";
  /** Use radio semantics inside a radiogroup instead of a toggle button. */
  radio?: boolean;
}

/** Signature 3D clay button with a colorful food illustration. */
export function ClayButton({ icon, label, pressed = false, layout = "row", radio = false, className = "", ...props }: ClayButtonProps) {
  const a11y = radio ? { role: "radio", "aria-checked": pressed } : { "aria-pressed": pressed };
  return (
    <button
      type="button"
      {...a11y}
      className={`clay-btn shrink-0 rounded-md border border-outline-variant bg-surface text-on-surface ${
        layout === "row"
          ? "inline-flex min-h-[52px] items-center gap-gutter-sm px-gutter-lg py-gutter-sm"
          : "flex min-h-12 flex-col items-center gap-1 p-2"
      } ${className}`}
      {...props}
    >
      {layout === "row" ? (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container">{foodIcons[icon](24)}</span>
      ) : (
        foodIcons[icon](24)
      )}
      <span className={`font-label ${layout === "row" ? "text-label-lg" : "text-label-sm"}`}>{label}</span>
    </button>
  );
}
