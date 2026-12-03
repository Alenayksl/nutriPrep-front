import { useEffect, useId, useState, type FormEvent } from "react";
import { mealPlanApi, recipeApi } from "../../api/endpoints";
import { DAYS_OF_WEEK, MEAL_TYPES, type DayOfWeek, type MealPlanEntry, type MealType, type WeeklyPlan } from "../../api/types";
import { Button, ClayButton } from "../../components/ui/Button";
import { Field, Select, controlClass } from "../../components/ui/Field";
import Modal from "../../components/ui/Modal";
import { useToast } from "../../components/ui/Toast";
import { useAsync } from "../../hooks/useAsync";
import { currentWeek, formatShort, fromInputDate, kcal, toInputDate, weekdayOf } from "./week";

export interface Slot {
  day: DayOfWeek;
  meal: MealType;
}

interface Props {
  open: boolean;
  /** Preselected slot; when it holds a meal, that meal's recipe is preselected too. */
  slot: Slot | null;
  plan: WeeklyPlan | null;
  onClose: () => void;
  onSaved: () => void;
}

/** Date picker (this week only), meal type and recipe. Replaces the slot's meal if it already has one. */
export function AddMealModal({ open, slot, plan, onClose, onSaved }: Props) {
  const notify = useToast();
  const dateId = useId();
  const { dates, today } = currentWeek();
  const [day, setDay] = useState<DayOfWeek>(today);
  const [meal, setMeal] = useState<MealType>("Breakfast");
  const [recipeId, setRecipeId] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const recipes = useAsync(() => (open ? recipeApi.list({ limit: 100 }).then((r) => r.data) : Promise.resolve(null)), [open]);

  const entryAt = (d: DayOfWeek, m: MealType): MealPlanEntry | null => plan?.days.find((x) => x.dayOfWeek === d)?.meals[m] ?? null;

  // Reset the form each time it opens.
  useEffect(() => {
    if (!open) return;
    const d = slot?.day ?? today;
    const m = slot?.meal ?? "Breakfast";
    setDay(d);
    setMeal(m);
    setRecipeId(String(entryAt(d, m)?.recipeId ?? ""));
    setQuery("");
    setError(null);
    setSaving(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const current = entryAt(day, meal);
  const unchanged = current?.recipeId === Number(recipeId);
  const dayIndex = DAYS_OF_WEEK.indexOf(day);
  const q = query.trim().toLowerCase();
  const options = (recipes.data ?? []).filter((r) => !q || r.title.toLowerCase().includes(q) || String(r.id) === recipeId);
  const byCategory = new Map<string, typeof options>();
  for (const r of options) {
    const key = r.category?.name ?? "Other";
    byCategory.set(key, [...(byCategory.get(key) ?? []), r]);
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!recipeId) return setError("Choose a recipe.");
    if (unchanged) return onClose();
    setSaving(true);
    setError(null);
    try {
      const body = { recipeId: Number(recipeId), dayOfWeek: day, mealType: meal };
      if (current) await mealPlanApi.update(current.id, body);
      else await mealPlanApi.create(body);
      notify(`${current ? "Replaced" : "Added"} ${day} ${meal.toLowerCase()}.`);
      onSaved();
      onClose();
    } catch (err) {
      setSaving(false);
      setError((err as Error).message);
    }
  };

  return (
    <Modal open={open} title={current ? "Change meal" : "Add meal to week"} onClose={onClose} size="sm">
      <form id="add-meal-form" noValidate onSubmit={onSubmit} className="flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor={dateId} className="font-label text-label-lg text-on-surface">
            Date
          </label>
          <input
            id={dateId}
            type="date"
            required
            min={toInputDate(dates[0])}
            max={toInputDate(dates[6])}
            value={toInputDate(dates[dayIndex])}
            onChange={(e) => {
              const picked = fromInputDate(e.target.value);
              if (picked && picked >= dates[0] && picked <= dates[6]) setDay(weekdayOf(picked));
            }}
            aria-describedby={`${dateId}-hint`}
            className={controlClass()}
          />
          <p id={`${dateId}-hint`} className="text-label-md text-on-surface-variant">
            {day}, {formatShort(dates[dayIndex])}. Plans cover this week, Monday to Sunday.
          </p>
        </div>

        <fieldset>
          <legend className="mb-gutter-xs font-label text-label-lg text-on-surface">Meal type</legend>
          <div role="radiogroup" aria-label="Meal type" className="grid grid-cols-3 gap-gutter-sm">
            {MEAL_TYPES.map((m) => (
              <ClayButton key={m} radio icon={m} label={m} layout="stack" pressed={meal === m} onClick={() => setMeal(m)} />
            ))}
          </div>
        </fieldset>

        <Field label="Find a recipe">
          {(p) => <input {...p} type="search" placeholder="Search by name" value={query} onChange={(e) => setQuery(e.target.value)} className={controlClass()} />}
        </Field>
        <Field label="Recipe" error={error && !recipeId ? error : undefined}>
          {(p) => (
            <Select {...p} value={recipeId} onChange={(e) => { setRecipeId(e.target.value); setError(null); }} disabled={recipes.loading}>
              <option value="">{recipes.loading ? "Loading recipes…" : options.length ? "Choose a recipe…" : "No recipes match"}</option>
              {[...byCategory].map(([category, list]) => (
                <optgroup key={category} label={category}>
                  {list.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} · {r.calories != null ? kcal(r.calories) : "– kcal"}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
          )}
        </Field>

        <p className="text-body-md text-on-surface-variant" aria-live="polite">
          {!current
            ? `${day} ${meal.toLowerCase()} is free.`
            : unchanged
              ? `${current.recipe.title} is planned here. Pick another recipe to replace it.`
              : `Replaces ${current.recipe.title}.`}
        </p>
        {error && recipeId && (
          <p role="alert" className="text-body-md text-error">
            {error}
          </p>
        )}
        {recipes.error && <p role="alert" className="text-body-md text-error">{recipes.error}</p>}

        <Button type="submit" className="w-full" disabled={saving}>
          {saving ? "Saving…" : unchanged ? "Keep this meal" : current ? "Replace meal" : "Add to planner"}
        </Button>
      </form>
    </Modal>
  );
}
