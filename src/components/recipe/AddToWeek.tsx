import { useState, type FormEvent } from "react";
import { mealPlanApi, userApi } from "../../api/endpoints";
import { DAYS_OF_WEEK, MEAL_TYPES, type DayOfWeek, type MealType, type Recipe } from "../../api/types";
import { useAuth } from "../../auth/AuthContext";
import { useAsync } from "../../hooks/useAsync";
import { Button, ClayButton } from "../ui/Button";
import { Field, Select } from "../ui/Field";
import { useToast } from "../ui/Toast";

const today = (): DayOfWeek => DAYS_OF_WEEK[(new Date().getDay() + 6) % 7];
const defaultMeal = (recipe: Recipe): MealType =>
  (MEAL_TYPES as readonly string[]).includes(recipe.category?.name ?? "") ? (recipe.category!.name as MealType) : "Lunch";

/** Pick a day and meal for a recipe; replaces the slot's current recipe if there is one. */
export function AddToWeek({ recipe, onDone, onCancel }: { recipe: Recipe; onDone: () => void; onCancel: () => void }) {
  const { user } = useAuth();
  const notify = useToast();
  const [day, setDay] = useState<DayOfWeek>(today);
  const [meal, setMeal] = useState<MealType>(() => defaultMeal(recipe));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const plan = useAsync(() => userApi.weeklyPlan(user!.id), [user?.id]);

  const current = plan.data?.days.find((d) => d.dayOfWeek === day)?.meals[meal] ?? null;
  const alreadyThere = current?.recipeId === recipe.id;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (alreadyThere) return onDone();
    setSaving(true);
    setError(null);
    try {
      const body = { recipeId: recipe.id, dayOfWeek: day, mealType: meal };
      if (current) await mealPlanApi.update(current.id, body);
      else await mealPlanApi.create(body);
      notify(`Added to ${day} ${meal.toLowerCase()}.`);
      onDone();
    } catch (err) {
      setSaving(false);
      setError((err as Error).message);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex animate-fade-in flex-col gap-gutter-md">
      <h3 className="font-label text-label-lg text-on-surface">Add to my week</h3>
      <Field label="Day">
        {(p) => (
          <Select {...p} value={day} onChange={(e) => setDay(e.target.value as DayOfWeek)}>
            {DAYS_OF_WEEK.map((d) => (
              <option key={d} value={d}>
                {d}
                {d === today() ? " (today)" : ""}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <fieldset>
        <legend className="mb-gutter-xs font-label text-label-lg text-on-surface">Meal</legend>
        <div role="radiogroup" aria-label="Meal" className="grid grid-cols-3 gap-gutter-sm">
          {MEAL_TYPES.map((m) => (
            <ClayButton key={m} radio icon={m} label={m} layout="stack" pressed={meal === m} onClick={() => setMeal(m)} />
          ))}
        </div>
      </fieldset>
      <p className="min-h-5 text-body-md text-on-surface-variant" aria-live="polite">
        {plan.loading
          ? "Checking your week…"
          : alreadyThere
            ? "This recipe is already planned here."
            : current
              ? `Replaces ${current.recipe.title}.`
              : "This slot is free."}
      </p>
      {error && (
        <p role="alert" className="text-body-md text-error">
          {error}
        </p>
      )}
      <div className="flex gap-gutter-sm">
        <Button variant="secondary" onClick={onCancel}>
          Back
        </Button>
        <Button type="submit" className="flex-1" disabled={saving || plan.loading}>
          {saving ? "Saving…" : current && !alreadyThere ? "Replace meal" : "Add to plan"}
        </Button>
      </div>
    </form>
  );
}
