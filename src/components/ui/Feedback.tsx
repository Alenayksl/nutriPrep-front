import type { ReactNode } from "react";
import { AlertIcon } from "../icons";
import { Button } from "./Button";

export function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-gutter-sm py-section text-on-surface-variant">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-outline-variant border-t-primary" aria-hidden="true" />
      <span className="text-body-md">{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-gutter-sm rounded-xl border border-outline-variant bg-surface-container-low px-gutter-lg py-section text-center"
    >
      <AlertIcon size={28} className="text-error" />
      <p className="text-body-md text-on-surface">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-gutter-sm rounded-xl border border-dashed border-outline-variant px-gutter-lg py-section text-center">
      <h3 className="font-title text-title-lg">{title}</h3>
      {children && <div className="text-body-md text-on-surface-variant">{children}</div>}
    </div>
  );
}
