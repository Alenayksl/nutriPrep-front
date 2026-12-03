import type { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { Role } from "../api/types";
import { useAuth } from "./AuthContext";
import { ButtonLink } from "../components/ui/Button";
import { Spinner } from "../components/ui/Feedback";

// Route guards. They only shape the UI: the API checks tokens, scopes and ownership on every request.

export interface RedirectState {
  from?: string;
  expired?: boolean;
}

/** Signed-out visitors go to /login, then come back to the page they asked for. */
export function RequireAuth({ children }: { children?: ReactNode }) {
  const { user, loading, sessionExpired, signedOut } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner label="Checking your session…" />;
  // Signing out (or deleting the account) on a protected page goes home, not to the sign-in form.
  if (!user && signedOut) return <Navigate to="/" replace />;
  if (!user) {
    const state: RedirectState = { from: location.pathname + location.search, expired: sessionExpired };
    return <Navigate to="/login" replace state={state} />;
  }
  return children ?? <Outlet />;
}

/** Signed-in users without one of the roles see a "not allowed" screen. Use inside RequireAuth. */
export function RequireRole({ roles, children }: { roles: Role[]; children?: ReactNode }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) return <Forbidden />;
  return children ?? <Outlet />;
}

/** Sign in and sign up are for signed-out visitors only. */
export function GuestOnly({ children }: { children?: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner label="Checking your session…" />;
  if (user) {
    const from = (location.state as RedirectState | null)?.from;
    return <Navigate to={from && from !== "/login" ? from : "/planner"} replace />;
  }
  return children ?? <Outlet />;
}

export function Forbidden() {
  return (
    <section className="mx-auto flex max-w-xl animate-enter flex-col items-center gap-gutter-md px-gutter-md py-section text-center">
      <h1 className="font-display text-display-lg-mobile md:text-headline-lg">Not available for your account</h1>
      <p className="text-body-lg text-on-surface-variant">
        Your account can browse recipes, but planning meals and writing recipes need a member account.
      </p>
      <ButtonLink to="/recipes">Browse recipes</ButtonLink>
    </section>
  );
}
