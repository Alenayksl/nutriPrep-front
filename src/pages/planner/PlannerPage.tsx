import { useState } from "react";
import { Link } from "react-router-dom";
import { mealPlanApi, userApi } from "../../api/endpoints";
import { MEAL_TYPES, type MealPlanEntry, type MealType, type PlanDay } from "../../api/types";
import { useAuth } from "../../auth/AuthContext";
import { CloseIcon, EditIcon, PlusIcon } from "../../components/icons";
import { recipeHref } from "../../components/recipe/RecipeCard";
import { Button } from "../../components/ui/Button";
import { ErrorState, Spinner } from "../../components/ui/Feedback";
import { Toggle } from "../../components/ui/Field";
import { useToast } from "../../components/ui/Toast";
import { useAsync } from "../../hooks/useAsync";
import { AddMealModal, type Slot } from "./AddMealModal";
import { currentWeek, DAILY_GUIDE_KCAL, formatRange, formatShort, kcal } from "./week";

export default function PlannerPage() {
  const { user } = useAuth();
  const notify = useToast();
  const { data: plan, setData: setPlan, loading, error, reload } = useAsync(() => userApi.weeklyPlan(user!.id), [user?.id]);
  const [modal, setModal] = useState<{ open: boolean; slot: Slot | null }>({ open: false, slot: null });
  const [busy, setBusy] = useState<number | null>(null);
  const [sharing, setSharing] = useState(false);
  const { dates, today } = currentWeek();

  if (loading && !plan) return <Spinner label="Loading your week…" />;
  if (error || !plan) {
    return (
      <div className="mx-auto max-w-3xl px-gutter-md py-section">
        <ErrorState message={error ?? "We couldn't load your plan."} onRetry={reload} />
      </div>
    );
  }

  const planned = plan.days.reduce((n, d) => n + MEAL_TYPES.filter((m) => d.meals[m]).length, 0);
  const plannedDays = plan.days.filter((d) => MEAL_TYPES.some((m) => d.meals[m])).length;
  const average = plannedDays ? plan.weekTotals.calories / plannedDays : 0;

  const openSlot = (slot: Slot | null) => setModal({ open: true, slot });

  const remove = async (entry: MealPlanEntry) => {
    setBusy(entry.id);
    try {
      await mealPlanApi.remove(entry.id);
      notify(`Removed ${entry.recipe.title} from ${entry.dayOfWeek}.`);
      reload();
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };

  const toggleShare = async (isPublic: boolean) => {
    setSharing(true);
    try {
      await userApi.setPlanVisibility(user!.id, isPublic);
      setPlan({ ...plan, isPublic });
      notify(isPublic ? "Your week is visible in Community." : "Your week is private again.");
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl animate-enter px-gutter-md py-gutter-lg md:px-gutter-xl md:py-gutter-xl">
      <header className="mb-gutter-lg flex flex-wrap items-end justify-between gap-gutter-md border-b border-outline-variant pb-gutter-lg md:mb-gutter-xl">
        <div>
          <h1 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">Weekly planner</h1>
          <p className="text-body-md text-on-surface-variant">
            {formatRange(dates)} · {planned} of 21 meals planned
          </p>
        </div>
        <Button onClick={() => openSlot(null)} className="w-full sm:w-auto">
          <PlusIcon size={18} /> Add meal
        </Button>
      </header>

      <div className="grid grid-cols-1 items-start gap-gutter-lg xl:grid-cols-[1fr_280px] xl:gap-gutter-xl">
        <section aria-label="Days of the week" className="grid grid-cols-1 gap-gutter-md md:grid-cols-2 lg:grid-cols-7 lg:gap-gutter-sm">
          {plan.days.map((day, i) => (
            <DayColumn
              key={day.dayOfWeek}
              day={day}
              date={dates[i]}
              isToday={day.dayOfWeek === today}
              busyId={busy}
              onAdd={(meal) => openSlot({ day: day.dayOfWeek, meal })}
              onRemove={remove}
            />
          ))}
        </section>

        <aside aria-labelledby="totals-heading" className="flex flex-col gap-gutter-lg rounded-xl border border-outline-variant bg-surface-container-low p-gutter-lg">
          <div>
            <h2 id="totals-heading" className="font-title text-title-lg text-on-surface">
              Week totals
            </h2>
            <p className="text-body-md text-on-surface-variant">
              {plannedDays ? `About ${kcal(average)} a day across ${plannedDays} planned ${plannedDays === 1 ? "day" : "days"}.` : "Nothing planned yet."}
            </p>
          </div>
          <dl className="flex flex-col">
            <Total label="Weekly calories" value={kcal(plan.weekTotals.calories)} />
            <Total label="Protein" value={`${Math.round(plan.weekTotals.protein)}g`} dot="bg-macro-protein" />
            <Total label="Carbs" value={`${Math.round(plan.weekTotals.carbs)}g`} dot="bg-macro-carbs" />
            <Total label="Fat" value={`${Math.round(plan.weekTotals.fat)}g`} dot="bg-macro-fat" last />
          </dl>
          <div className="flex flex-col gap-gutter-xs border-t border-outline-variant pt-gutter-md">
            <Toggle
              id="share-week"
              checked={plan.isPublic}
              onChange={(v) => !sharing && toggleShare(v)}
              label={<span className="font-label text-label-lg">Share my week</span>}
            />
            <p className="text-label-md text-on-surface-variant">
              {plan.isPublic ? (
                <>
                  Visible in <Link to="/community" className="underline underline-offset-2">Community</Link>.
                </>
              ) : (
                "Only you can see this plan."
              )}
            </p>
          </div>
        </aside>
      </div>

      <AddMealModal open={modal.open} slot={modal.slot} plan={plan} onClose={() => setModal((m) => ({ ...m, open: false }))} onSaved={reload} />
    </div>
  );
}

function Total({ label, value, dot, last }: { label: string; value: string; dot?: string; last?: boolean }) {
  return (
    <div className={`flex items-center justify-between py-2 ${last ? "" : "border-b border-outline-variant"}`}>
      <dt className="inline-flex items-center gap-2 text-body-md text-on-surface-variant">
        {dot && <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden="true" />}
        {label}
      </dt>
      <dd className="font-title text-title-md text-on-surface tabular-nums">{value}</dd>
    </div>
  );
}

interface DayProps {
  day: PlanDay;
  date: Date;
  isToday: boolean;
  busyId: number | null;
  onAdd: (meal: MealType) => void;
  onRemove: (entry: MealPlanEntry) => void;
}

function DayColumn({ day, date, isToday, busyId, onAdd, onRemove }: DayProps) {
  const total = day.totals.calories;
  const percent = Math.min(100, Math.round((total / DAILY_GUIDE_KCAL) * 100));
  const headingId = `day-${day.dayOfWeek}`;
  return (
    <article
      aria-labelledby={headingId}
      className={`flex min-w-0 flex-col gap-gutter-sm rounded-xl border bg-surface p-gutter-md lg:p-gutter-sm ${isToday ? "border-primary" : "border-outline-variant"}`}
    >
      <div className="flex flex-col gap-1.5 border-outline-variant lg:border-b lg:pb-gutter-xs">
        <div className="flex items-baseline justify-between gap-gutter-xs lg:flex-col lg:items-start lg:gap-0">
          <h2 id={headingId} className="font-title text-title-md text-on-surface lg:font-label lg:text-label-lg">
            <span className="lg:hidden">{day.dayOfWeek}</span>
            <span className="hidden lg:inline">{day.dayOfWeek.slice(0, 3)}</span>
            <span className="ml-gutter-xs font-label text-label-sm text-on-surface-variant">
              {formatShort(date)}
              {isToday && <span className="ml-1 rounded-full bg-primary px-1.5 py-0.5 text-on-primary">Today</span>}
            </span>
          </h2>
          <span className="font-label text-label-md text-on-surface-variant tabular-nums lg:text-label-sm">{kcal(total)}</span>
        </div>
        <div
          role="meter"
          aria-label={`${day.dayOfWeek} calories against a ${DAILY_GUIDE_KCAL.toLocaleString("en-US")} kcal guide`}
          aria-valuemin={0}
          aria-valuemax={DAILY_GUIDE_KCAL}
          aria-valuenow={Math.round(total)}
          className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container"
        >
          <div className="h-full rounded-full bg-primary transition-[width] duration-[400ms] ease-state-change" style={{ width: `${percent}%` }} />
        </div>
      </div>

      <ul className="flex flex-col gap-1.5">
        {MEAL_TYPES.map((meal) => {
          const entry = day.meals[meal];
          return (
            <li key={meal} className="animate-fade-in">
              {entry ? (
                <MealSlot entry={entry} busy={busyId === entry.id} onChange={() => onAdd(meal)} onRemove={() => onRemove(entry)} />
              ) : (
                <button
                  type="button"
                  onClick={() => onAdd(meal)}
                  aria-label={`Add ${meal.toLowerCase()} for ${day.dayOfWeek}`}
                  className="flex min-h-11 w-full items-center justify-center gap-1 rounded-md border border-dashed border-outline p-2 font-label text-label-md text-on-surface-variant transition-colors duration-[120ms] hover:border-primary hover:text-on-surface lg:min-h-14 lg:text-label-sm"
                >
                  <PlusIcon size={14} />
                  <span aria-hidden="true">
                    Add<span className="lg:hidden"> {meal.toLowerCase()}</span>
                  </span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </article>
  );
}

function MealSlot({ entry, busy, onChange, onRemove }: { entry: MealPlanEntry; busy: boolean; onChange: () => void; onRemove: () => void }) {
  const where = `${entry.dayOfWeek} ${entry.mealType.toLowerCase()}`;
  return (
    <div className={`group flex items-center gap-gutter-xs rounded-md border border-outline-variant bg-surface-container-low p-2 transition-opacity lg:flex-col lg:items-stretch ${busy ? "opacity-50" : ""}`}>
      <Link to={recipeHref(entry.recipeId)} className="min-w-0 flex-1 rounded-sm text-body-md lg:text-label-sm">
        <span className="text-on-surface-variant">
          {entry.mealType}
          <span className="lg:hidden"> · </span>
        </span>
        <span className="font-semibold text-on-surface group-hover:underline lg:mt-0.5 lg:block lg:line-clamp-2">{entry.recipe.title}</span>
      </Link>
      <div className="flex shrink-0 items-center gap-1 lg:justify-between">
        <span className="mr-1 font-label text-label-md text-on-surface-variant tabular-nums lg:text-label-sm">{Math.round(entry.recipe.calories ?? 0)}</span>
        <button
          type="button"
          onClick={onChange}
          aria-label={`Change ${where}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
        >
          <EditIcon size={14} />
        </button>
        <button
          type="button"
          onClick={onRemove}
          disabled={busy}
          aria-label={`Remove ${entry.recipe.title} from ${where}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant hover:bg-error-container hover:text-error"
        >
          <CloseIcon size={14} />
        </button>
      </div>
    </div>
  );
}
