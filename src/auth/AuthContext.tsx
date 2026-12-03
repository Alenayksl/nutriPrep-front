import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { loginWithPassword, logoutSession, SESSION_EXPIRED_EVENT, tokenStore } from "../api/client";
import { authApi } from "../api/endpoints";
import type { Role, User } from "../api/types";

interface AuthState {
  user: User | null;
  /** True while a stored session is being restored on first load. */
  loading: boolean;
  /** True after the session ended on its own (refresh token expired or revoked). */
  sessionExpired: boolean;
  /** True right after the user chose to sign out, so guards send them home instead of to sign in. */
  signedOut: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => tokenStore.get() !== null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const { pathname } = useLocation();

  // Every sign-out ends on the home page; once there, protected pages should ask for sign-in again.
  useEffect(() => {
    if (signedOut && pathname === "/") setSignedOut(false);
  }, [signedOut, pathname]);

  // Restore the session from stored tokens.
  useEffect(() => {
    if (!tokenStore.get()) return;
    let cancelled = false;
    authApi
      .me()
      .then((me) => !cancelled && setUserState(me))
      .catch(() => tokenStore.set(null))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  // The API client fires this when a refresh fails; drop the user so guards redirect to sign in.
  useEffect(() => {
    // The event only fires when stored tokens existed, so a session really did end.
    const onExpired = () => {
      setSessionExpired(true);
      setUserState(null);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  // Signing out in one tab signs out the others.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "nutriprep.tokens" && e.newValue === null) setUserState(null);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    await loginWithPassword(email, password);
    const me = await authApi.me();
    setUserState(me);
    setSessionExpired(false);
    setSignedOut(false);
    return me;
  }, []);

  const logout = useCallback(async () => {
    await logoutSession();
    setUserState(null);
    setSessionExpired(false);
    setSignedOut(true);
  }, []);

  const setUser = useCallback((next: User) => setUserState(next), []);

  const value = useMemo(
    () => ({ user, loading, sessionExpired, signedOut, login, logout, setUser }),
    [user, loading, sessionExpired, signedOut, login, logout, setUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

/** Roles that may create recipes and plan meals. */
export const PLANNER_ROLES: Role[] = ["MEMBER", "ADMIN"];

/** Authors and admins may change a recipe; the API enforces the same rule. */
export const canEditRecipe = (user: User | null, authorId: number) =>
  !!user && (user.id === authorId || user.role === "ADMIN");
