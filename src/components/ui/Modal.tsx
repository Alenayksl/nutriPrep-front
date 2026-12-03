import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "../icons";

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
  /** Hide the title bar, for layouts that draw their own header (e.g. recipe detail). */
  bare?: boolean;
}

const widths = { sm: "md:max-w-md", md: "md:max-w-xl", lg: "md:max-w-3xl" };

/** Centered dialog on desktop, bottom sheet on mobile. */
export default function Modal({ open, title, onClose, children, footer, size = "md", bare = false }: ModalProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex animate-fade-in items-end justify-center bg-primary/40 md:items-center md:p-gutter-xl"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={bare ? undefined : titleId}
        aria-label={bare ? title : undefined}
        tabIndex={-1}
        className={`flex max-h-[92vh] w-full animate-sheet-up flex-col overflow-hidden rounded-t-xl border-t border-outline-variant bg-surface text-on-surface shadow-[0_-8px_24px_rgba(10,10,10,0.12)] outline-none md:animate-scale-in md:rounded-xl md:border md:shadow-raised ${widths[size]}`}
      >
        {!bare && (
          <header className="flex items-center justify-between gap-gutter-md border-b border-outline-variant py-gutter-sm pr-gutter-sm pl-gutter-lg">
            <h2 id={titleId} className="font-title text-title-lg">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface-container"
            >
              <CloseIcon />
            </button>
          </header>
        )}
        <div className={`overflow-y-auto ${bare ? "" : "p-gutter-lg"}`}>{children}</div>
        {footer && (
          <footer className="flex flex-wrap justify-end gap-gutter-sm border-t border-outline-variant bg-surface-container-low px-gutter-lg py-gutter-md">
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
}
