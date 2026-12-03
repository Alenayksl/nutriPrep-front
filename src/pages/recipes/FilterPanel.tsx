import { useEffect, useId, useState } from "react";
import { RECIPE_PRESETS, type Category } from "../../api/types";
import { ClayButton } from "../../components/ui/Button";
import { Field, Select, UnitInput } from "../../components/ui/Field";
import { GOAL_LABELS } from "../../components/recipe/goals";
import { CALORIE_RANGE, type FilterPatch, type RecipeFilters } from "./filters";

interface Props {
  filters: RecipeFilters;
  categories: Category[];
  /** Receives only the changed fields. */
  onChange: (patch: FilterPatch) => void;
}

/** Category, goal, calorie and protein filters. Used in the sidebar (lg+) and in the bottom sheet (smaller screens). */
export function FilterPanel({ filters, categories, onChange }: Props) {
  const kcalId = useId();
  // Slider and number input keep a draft so the list is not refetched on every keystroke or pixel.
  const [kcal, setKcal] = useState(filters.maxCalories ?? CALORIE_RANGE.max);
  const [protein, setProtein] = useState(filters.minProtein ? String(filters.minProtein) : "");

  useEffect(() => setKcal(filters.maxCalories ?? CALORIE_RANGE.max), [filters.maxCalories]);
  useEffect(() => setProtein(filters.minProtein ? String(filters.minProtein) : ""), [filters.minProtein]);

  useEffect(() => {
    const maxCalories = kcal >= CALORIE_RANGE.max ? undefined : kcal;
    const parsed = Math.min(Math.max(Math.round(Number(protein)), 0), 200);
    const minProtein = protein && parsed > 0 ? parsed : undefined;
    if (maxCalories === filters.maxCalories && minProtein === filters.minProtein) return;
    const t = setTimeout(() => onChange({ maxCalories, minProtein, page: 1 }), 350);
    return () => clearTimeout(t);
    // Only the drafts should schedule a commit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kcal, protein]);

  const toggleGoal = (goal: (typeof RECIPE_PRESETS)[number]) =>
    onChange(({ preset }) => ({
      page: 1,
      preset: preset.includes(goal) ? preset.filter((g) => g !== goal) : [...preset, goal],
    }));

  return (
    <div className="flex flex-col gap-gutter-lg">
      <Field label="Category">
        {(p) => (
          <Select
            {...p}
            value={filters.categoryId ?? ""}
            onChange={(e) => onChange({ categoryId: Number(e.target.value) || undefined, page: 1 })}
          >
            <option value="">All meals</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <fieldset className="flex flex-col gap-gutter-sm">
        <legend className="mb-gutter-sm font-label text-label-lg text-on-surface">Goal filters</legend>
        <div className="grid grid-cols-2 gap-gutter-sm lg:grid-cols-1">
          {RECIPE_PRESETS.map((goal) => (
            <ClayButton
              key={goal}
              icon={goal}
              label={GOAL_LABELS[goal]}
              pressed={filters.preset.includes(goal)}
              onClick={() => toggleGoal(goal)}
              className="w-full !px-gutter-md"
            />
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between">
          <label htmlFor={kcalId} className="font-label text-label-lg text-on-surface">
            Max calories
          </label>
          <output htmlFor={kcalId} className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
            {kcal >= CALORIE_RANGE.max ? "Any" : `${kcal} kcal`}
          </output>
        </div>
        <input
          id={kcalId}
          type="range"
          min={CALORIE_RANGE.min}
          max={CALORIE_RANGE.max}
          step={CALORIE_RANGE.step}
          value={kcal}
          aria-valuetext={kcal >= CALORIE_RANGE.max ? "Any amount" : `${kcal} calories`}
          onChange={(e) => setKcal(Number(e.target.value))}
          className="h-11 w-full cursor-pointer accent-primary"
        />
      </div>

      <Field label="Min protein" hint="Leave empty for any amount.">
        {(p) => (
          <UnitInput
            {...p}
            unit="g"
            min={0}
            max={200}
            inputMode="numeric"
            placeholder="0"
            value={protein}
            onChange={(e) => setProtein(e.target.value)}
          />
        )}
      </Field>
    </div>
  );
}
