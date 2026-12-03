import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AlertIcon, CheckCircleIcon } from "../icons";

type Kind = "success" | "error";
interface Toast {
  id: number;
  kind: Kind;
  message: string;
}

const ToastContext = createContext<((message: string, kind?: Kind) => void) | null>(null);
let nextId = 1;

/** Pill-shaped toasts that slide up from the bottom (above the mobile tab bar). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const notify = useCallback((message: string, kind: Kind = "success") => {
    const id = nextId++;
    setToasts((list) => [...list, { id, kind, message }]);
    window.setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 2600);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-gutter-md bottom-20 z-[70] flex flex-col items-center gap-gutter-sm md:inset-x-auto md:right-6 md:bottom-6 md:items-end"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`inline-flex animate-toast-in items-center gap-gutter-sm rounded-full px-gutter-lg py-gutter-sm font-label text-label-md shadow-toast ${
              t.kind === "error" ? "bg-error text-on-error" : "bg-primary text-on-primary"
            }`}
          >
            {t.kind === "error" ? <AlertIcon size={16} /> : <CheckCircleIcon size={16} />}
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
