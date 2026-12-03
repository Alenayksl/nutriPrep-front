import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { LogoIcon } from "../../components/icons";

/** Centered card shared by sign in and sign up. */
export function AuthCard({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <section className="flex min-h-[calc(100dvh-4rem)] items-start justify-center bg-surface px-gutter-md py-gutter-xl md:items-center md:bg-surface-container-low md:py-section">
      <div className="flex w-full max-w-md animate-enter flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface p-gutter-lg shadow-[0_8px_24px_rgba(10,10,10,0.06)] md:gap-gutter-lg md:p-gutter-xl">
        <header className="flex flex-col gap-gutter-sm">
          <Link to="/" className="inline-flex items-center gap-gutter-sm self-start rounded-default">
            <LogoIcon size={28} />
            <span className="font-title text-title-lg">NutriPrep</span>
          </Link>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg">{title}</h1>
          <p className="text-body-md text-on-surface-variant">{subtitle}</p>
        </header>
        {children}
        <footer className="border-t border-outline-variant pt-gutter-md text-center text-body-md text-on-surface-variant">{footer}</footer>
      </div>
    </section>
  );
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
