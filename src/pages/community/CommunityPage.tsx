import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { mealPlanApi } from "../../api/endpoints";
import { DAYS_OF_WEEK, MEAL_TYPES, type PublicPlan } from "../../api/types";
import { useAuth } from "../../auth/AuthContext";
import Avatar from "../../components/ui/Avatar";
import { Button, ButtonLink } from "../../components/ui/Button";
import { EmptyState, ErrorState, Spinner } from "../../components/ui/Feedback";
import { kcal } from "../planner/week";
import { ownerName, planAverages, sharedOn } from "./planStats";
import { WeekModal } from "./WeekModal";

const PAGE_SIZE = 10;

export default function CommunityPage() {
  const { user } = useAuth();
  const [plans, setPlans] = useState<PublicPlan[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<PublicPlan | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    mealPlanApi
      .publicPlans(page, PAGE_SIZE)
      .then((res) => {
        if (cancelled) return;
        // "Load more" appends; page 1 replaces (first load and retry).
        setPlans((prev) => (page === 1 ? res.data : [...prev, ...res.data]));
        setTotalPages(res.meta.totalPages);
      })
      .catch((err: Error) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [page, retry]);

  return (
    <div className="mx-auto flex w-full max-w-3xl animate-enter flex-col gap-gutter-lg px-gutter-md py-gutter-lg md:gap-gutter-xl md:px-gutter-xl md:py-section">
      <header className="flex flex-wrap items-end justify-between gap-gutter-md border-b border-outline-variant pb-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">Community weeks</h1>
          <p className="text-body-md text-on-surface-variant">Real 21-meal weekly plans shared by NutriPrep members.</p>
        </div>
        {user && (
          <ButtonLink to="/planner" variant="secondary" size="sm" className="min-h-11">
            Share my week
          </ButtonLink>
        )}
      </header>

      {loading && plans.length === 0 ? (
        <Spinner label="Loading shared weeks…" />
      ) : error && plans.length === 0 ? (
        <ErrorState message={error} onRetry={() => setRetry((n) => n + 1)} />
      ) : plans.length === 0 ? (
        <EmptyState title="No shared weeks yet">
          <p>
            Be the first: turn on <Link to="/planner" className="underline underline-offset-2">Share my week</Link> in your planner.
          </p>
        </EmptyState>
      ) : (
        <>
          <ul className="flex flex-col gap-gutter-md md:gap-gutter-lg">
            {plans.map((plan) => (
              <li key={plan.owner.id}>
                <PlanCard plan={plan} mine={plan.owner.id === user?.id} onOpen={() => setOpen(plan)} />
              </li>
            ))}
          </ul>
          {error && (
            <p role="alert" className="text-center text-body-md text-error">
              {error}
            </p>
          )}
          {page < totalPages && (
            <Button variant="secondary" className="self-center" disabled={loading} onClick={() => setPage((p) => p + 1)}>
              {loading ? "Loading…" : "Load more weeks"}
            </Button>
          )}
        </>
      )}

      <WeekModal plan={open} onClose={() => setOpen(null)} />
    </div>
  );
}

function PlanCard({ plan, mine, onOpen }: { plan: PublicPlan; mine: boolean; onOpen: () => void }) {
  const avg = planAverages(plan);
  const name = ownerName(plan);
  return (
    <article className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface p-gutter-md transition duration-[240ms] ease-surface-enter hover:shadow-[0_8px_24px_rgba(10,10,10,0.06)] md:p-gutter-lg">
      <header className="flex items-center justify-between gap-gutter-sm">
        <div className="flex min-w-0 items-center gap-gutter-sm">
          <Avatar name={name} size="md" />
          <div className="min-w-0">
            <h2 className="truncate font-title text-title-md text-on-surface">
              {name}
              {mine && <span className="ml-gutter-xs rounded-full bg-primary px-2 py-0.5 align-middle font-label text-label-sm text-on-primary">You</span>}
            </h2>
            <p className="font-label text-label-md text-on-surface-variant">Shared {sharedOn(plan.sharedAt)}</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-surface-container px-gutter-md py-1 font-label text-label-md tabular-nums">{kcal(avg.calories)}/day</span>
      </header>

      <div className="flex flex-col gap-gutter-md rounded-md border border-outline-variant bg-surface-container-low p-gutter-md sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-title text-title-md text-on-surface">{name}'s week</p>
          <p className="text-body-md text-on-surface-variant">
            {plan.mealCount} of 21 meals planned · {Math.round(avg.protein)}g protein/day avg
          </p>
        </div>
        <MealDots plan={plan} />
      </div>

      <footer className="flex justify-end">
        <Button onClick={onOpen} className="w-full sm:w-auto" aria-label={`View ${name}'s week`}>
          View week
        </Button>
      </footer>
    </article>
  );
}

/** 7 columns (days) × 3 rows (meals); filled dots are planned meals. */
function MealDots({ plan }: { plan: PublicPlan }) {
  return (
    <div role="img" aria-label={`${plan.mealCount} of 21 meals planned`} className="grid shrink-0 grid-flow-col grid-cols-7 grid-rows-3 gap-1.5 self-start sm:self-auto">
      {DAYS_OF_WEEK.map((day) => {
        const d = plan.days.find((x) => x.dayOfWeek === day);
        return MEAL_TYPES.map((m) => (
          <span key={`${day}-${m}`} title={`${day.slice(0, 3)} ${m}`} className={`h-2.5 w-2.5 rounded-full ${d?.meals[m] ? "bg-primary" : "bg-outline-variant"}`} />
        ));
      })}
    </div>
  );
}
