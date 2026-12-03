import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { CalendarIcon, CloseIcon, HomeIcon, LogOutIcon, LogoIcon, MenuIcon, PlusIcon, SearchIcon, UserIcon, UsersIcon } from "../icons";
import { PLANNER_ROLES, useAuth } from "../../auth/AuthContext";
import { useToast } from "../ui/Toast";
import Avatar from "../ui/Avatar";

/** Signs out, then returns to the home page with a short confirmation. */
function useSignOut() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const notify = useToast();
  return async () => {
    await logout();
    navigate("/");
    notify("You're signed out.");
  };
}

const primaryLinks = [
  { to: "/", label: "Home", end: true },
  { to: "/recipes", label: "Recipes" },
  { to: "/planner", label: "Planner" },
  { to: "/community", label: "Community" },
];

const tabs = [
  { to: "/", label: "Home", icon: HomeIcon, end: true },
  { to: "/recipes", label: "Recipes", icon: SearchIcon },
  { to: "/planner", label: "Planner", icon: CalendarIcon },
  { to: "/community", label: "Community", icon: UsersIcon },
  { to: "/profile", label: "Profile", icon: UserIcon },
];

export default function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setDrawerOpen(false);
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col pb-16 md:pb-0">
      <a
        href="#main"
        className="fixed top-2 left-2 z-[60] -translate-y-20 rounded-full bg-primary px-gutter-md py-gutter-sm text-label-lg text-on-primary focus:translate-y-0"
      >
        Skip to content
      </a>
      <Header onOpenMenu={() => setDrawerOpen(true)} />
      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      <Footer />
      <BottomTabBar />
    </div>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-gutter-sm rounded-sm text-on-surface" aria-label="NutriPrep home">
      <LogoIcon size={compact ? 20 : 24} />
      <span className={`font-title tracking-tight ${compact ? "text-title-md" : "text-title-lg"}`}>NutriPrep</span>
    </Link>
  );
}

function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { user } = useAuth();
  const signOut = useSignOut();
  const canPlan = !!user && PLANNER_ROLES.includes(user.role);
  return (
    <header className="sticky top-0 z-40 border-b border-outline-variant bg-surface/85 backdrop-blur-md">
      {/* Desktop and tablet */}
      <div className="mx-auto hidden h-16 max-w-7xl items-center justify-between gap-gutter-lg px-gutter-lg md:flex lg:px-gutter-xl">
        <Brand />
        <nav aria-label="Primary" className="flex items-center gap-gutter-lg lg:gap-gutter-xl">
          {primaryLinks.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `inline-flex min-h-11 items-center border-b-2 font-label text-label-lg transition-colors duration-[120ms] ${
                  isActive ? "border-primary text-on-surface" : "border-transparent text-on-surface-variant hover:text-on-surface"
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-gutter-sm lg:gap-gutter-md">
          {user ? (
            <>
              {canPlan && (
                <Link
                  to="/recipes/new"
                  className="inline-flex min-h-11 items-center gap-gutter-xs rounded-full border border-outline-variant bg-surface px-gutter-md font-label text-label-lg text-on-surface transition-colors duration-[120ms] hover:bg-surface-container"
                >
                  <PlusIcon size={16} /> New recipe
                </Link>
              )}
              <Link
                to="/profile"
                aria-label={`${user.username ?? "Your"} profile`}
                className="rounded-full transition-transform duration-[120ms] hover:scale-105"
              >
                <Avatar name={user.username ?? user.email} />
              </Link>
              <button
                type="button"
                onClick={signOut}
                aria-label="Sign out"
                title="Sign out"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              >
                <LogOutIcon />
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="inline-flex min-h-11 items-center rounded-full bg-primary px-gutter-lg font-label text-label-lg text-on-primary transition-colors duration-[120ms] hover:bg-primary-container"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>

      {/* Mobile */}
      <div className="flex h-14 items-center justify-between px-gutter-md md:hidden">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-on-surface hover:bg-surface-container"
        >
          <MenuIcon />
        </button>
        <Brand compact />
        {user ? (
          <Link to="/profile" aria-label={`${user.username ?? "Your"} profile`} className="rounded-full">
            <Avatar name={user.username ?? user.email} size="sm" />
          </Link>
        ) : (
          <Link
            to="/login"
            aria-label="Sign in"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant text-on-surface"
          >
            <UserIcon size={18} />
          </Link>
        )}
      </div>
    </header>
  );
}

function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const signOut = useSignOut();
  const canPlan = !!user && PLANNER_ROLES.includes(user.role);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  const links = [
    { to: "/", label: "Home", end: true },
    { to: "/recipes", label: "Recipes" },
    { to: "/planner", label: "Weekly planner" },
    { to: "/community", label: "Community" },
    ...(canPlan ? [{ to: "/recipes/new", label: "New recipe" }] : []),
  ];

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <div className="absolute inset-0 animate-fade-in bg-primary/40" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] animate-drawer-in flex-col border-r border-outline-variant bg-surface p-gutter-lg"
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-md">
          <span className="font-title text-title-lg">NutriPrep</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            autoFocus
            className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface-container"
          >
            <CloseIcon />
          </button>
        </div>
        <nav aria-label="Mobile" className="flex flex-col gap-gutter-xs py-gutter-md">
          {links.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-11 items-center rounded-default px-gutter-sm font-label text-label-lg ${
                  isActive ? "bg-surface-container" : "hover:bg-surface-container"
                }`
              }
            >
              {label}
            </NavLink>
          ))}
          {user ? (
            <button
              type="button"
              onClick={signOut}
              className="flex min-h-11 items-center gap-gutter-sm rounded-default px-gutter-sm text-left font-label text-label-lg text-on-surface-variant hover:bg-surface-container"
            >
              <LogOutIcon size={18} /> Sign out
            </button>
          ) : (
            <NavLink
              to="/login"
              className="flex min-h-11 items-center rounded-default px-gutter-sm font-label text-label-lg text-on-surface-variant hover:bg-surface-container"
            >
              Sign in
            </NavLink>
          )}
        </nav>
        {user && (
          <div className="mt-auto flex items-center gap-gutter-sm border-t border-outline-variant pt-gutter-md">
            <Avatar name={user.username ?? user.email} />
            <div className="min-w-0">
              <p className="truncate font-title text-title-md">{user.username ?? "NutriPrep member"}</p>
              <p className="truncate text-body-md text-on-surface-variant">{user.email}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function BottomTabBar() {
  return (
    <nav
      aria-label="Bottom tabs"
      className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 items-center border-t border-outline-variant bg-surface/95 px-gutter-xs backdrop-blur-md md:hidden"
    >
      {tabs.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex min-h-11 flex-col items-center justify-center gap-0.5 ${isActive ? "text-on-surface" : "text-on-surface-variant"}`
          }
        >
          {({ isActive }) => (
            <>
              <Icon size={20} strokeWidth={isActive ? 2 : 1.5} />
              <span className="font-label text-label-sm">{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function Footer() {
  return (
    <footer className="mt-auto bg-primary text-on-primary">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-gutter-xl px-gutter-md py-section sm:grid-cols-2 sm:px-gutter-lg lg:grid-cols-4 lg:px-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <div className="inline-flex items-center gap-gutter-sm">
            <LogoIcon />
            <span className="font-title text-title-lg">NutriPrep</span>
          </div>
          <p className="text-body-md text-surface-container-highest">Calm, structured weekly meal planning for everyday kitchens.</p>
        </div>
        <FooterColumn
          title="Explore"
          links={[
            ["/recipes", "Recipes"],
            ["/planner", "Weekly planner"],
            ["/community", "Community plans"],
            ["/recipes/new", "Create recipe"],
          ]}
        />
        <FooterColumn
          title="About"
          links={[
            ["/", "Our approach"],
            ["/profile", "Account"],
            ["/login", "Sign in"],
          ]}
        />
        <div className="flex flex-col gap-gutter-sm">
          <h3 className="font-label text-label-lg">Contact</h3>
          <ul className="flex flex-col gap-gutter-xs text-body-md text-surface-container-highest">
            <li>hello@nutriprep.app</li>
            <li>@nutriprep</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div className="flex flex-col gap-gutter-sm">
      <h3 className="font-label text-label-lg">{title}</h3>
      <ul className="flex flex-col gap-gutter-xs text-body-md text-surface-container-highest">
        {links.map(([to, label]) => (
          <li key={label}>
            <Link to={to} className="hover:text-on-primary">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
