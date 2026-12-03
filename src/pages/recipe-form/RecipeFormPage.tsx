import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { categoryApi, recipeApi } from "../../api/endpoints";
import type { Recipe, RecipeInput } from "../../api/types";
import { canEditRecipe, useAuth } from "../../auth/AuthContext";
import { AlertIcon, CloseIcon, PlusIcon } from "../../components/icons";
import { recipeHref } from "../../components/recipe/RecipeCard";
import { Button, ButtonLink } from "../../components/ui/Button";
import { ErrorState, Spinner } from "../../components/ui/Feedback";
import { Field, Select, TextArea, TextInput, Toggle, UnitInput, controlClass } from "../../components/ui/Field";
import { useToast } from "../../components/ui/Toast";
import { useAsync } from "../../hooks/useAsync";

const NUTRIENTS = [
  { key: "calories", label: "Calories", unit: "kcal", max: 5000 },
  { key: "protein", label: "Protein", unit: "g", max: 500 },
  { key: "carbs", label: "Carbs", unit: "g", max: 500 },
  { key: "fat", label: "Fat", unit: "g", max: 500 },
] as const;
type NutrientKey = (typeof NUTRIENTS)[number]["key"];

interface FormState {
  title: string;
  categoryId: string;
  description: string;
  ingredients: { id: number; text: string }[];
  instructions: string;
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  isPublic: boolean;
}
type Errors = Partial<Record<"title" | "categoryId" | "description" | "ingredients" | "instructions" | NutrientKey, string>>;

const LIMITS = { title: 100, description: 300 } as const;
let rowId = 0;
const row = (text = "") => ({ id: ++rowId, text });

const emptyForm = (): FormState => ({
  title: "",
  categoryId: "",
  description: "",
  ingredients: [row(), row()],
  instructions: "",
  calories: "",
  protein: "",
  carbs: "",
  fat: "",
  isPublic: true,
});

const fromRecipe = (r: Recipe): FormState => ({
  title: r.title,
  categoryId: String(r.categoryId),
  description: r.description ?? "",
  ingredients: r.ingredients.length ? r.ingredients.map((t) => row(t)) : [row()],
  instructions: r.instructions,
  calories: r.calories != null ? String(r.calories) : "",
  protein: r.protein != null ? String(r.protein) : "",
  carbs: r.carbs != null ? String(r.carbs) : "",
  fat: r.fat != null ? String(r.fat) : "",
  isPublic: r.isPublic,
});

function validate(f: FormState): Errors {
  const e: Errors = {};
  if (!f.title.trim()) e.title = "Give your recipe a title.";
  else if (f.title.trim().length > LIMITS.title) e.title = `Keep the title under ${LIMITS.title} characters.`;
  if (!f.categoryId) e.categoryId = "Choose a category.";
  if (f.description.length > LIMITS.description) e.description = `Keep the description under ${LIMITS.description} characters.`;
  if (!f.ingredients.some((i) => i.text.trim())) e.ingredients = "Add at least one ingredient.";
  if (!f.instructions.trim()) e.instructions = "Describe how to make it.";
  for (const n of NUTRIENTS) {
    const raw = f[n.key].trim();
    const value = Number(raw);
    if (!raw) e[n.key] = "Required field";
    else if (!Number.isFinite(value) || value < 0) e[n.key] = "Use 0 or more.";
    else if (value > n.max) e[n.key] = `At most ${n.max}.`;
  }
  return e;
}

const toInput = (f: FormState): RecipeInput => ({
  title: f.title.trim(),
  categoryId: Number(f.categoryId),
  description: f.description.trim() || undefined,
  ingredients: f.ingredients.map((i) => i.text.trim()).filter(Boolean),
  instructions: f.instructions.trim(),
  calories: Number(f.calories),
  protein: Number(f.protein),
  carbs: Number(f.carbs),
  fat: Number(f.fat),
  isPublic: f.isPublic,
});

/** New and edit share one page; `/recipes/:id/edit` loads the recipe first and checks ownership. */
export default function RecipeFormPage() {
  const { id } = useParams();
  const recipeId = id ? Number(id) : null;
  const { user } = useAuth();
  const existing = useAsync(() => (recipeId ? recipeApi.get(recipeId) : Promise.resolve(null)), [recipeId]);

  if (recipeId !== null) {
    if (!Number.isInteger(recipeId) || recipeId <= 0) return <PageMessage title="Recipe not found" />;
    if (existing.loading) return <Spinner label="Loading recipe…" />;
    if (existing.error || !existing.data) {
      return (
        <div className="mx-auto max-w-2xl px-gutter-md py-section">
          <ErrorState message={existing.error ?? "We couldn't find this recipe."} onRetry={existing.reload} />
        </div>
      );
    }
    // The API enforces this too; checking here avoids showing a form that can't be saved.
    if (!canEditRecipe(user, existing.data.authorId)) {
      return <PageMessage title="You can't edit this recipe">Only the recipe's author or an admin can change it.</PageMessage>;
    }
    return <RecipeForm key={existing.data.id} recipe={existing.data} />;
  }
  return <RecipeForm />;
}

function PageMessage({ title, children }: { title: string; children?: string }) {
  return (
    <section className="mx-auto flex max-w-xl animate-enter flex-col items-center gap-gutter-md px-gutter-md py-section text-center">
      <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg">{title}</h1>
      {children && <p className="text-body-lg text-on-surface-variant">{children}</p>}
      <ButtonLink to="/recipes">Back to recipes</ButtonLink>
    </section>
  );
}

function RecipeForm({ recipe }: { recipe?: Recipe }) {
  const navigate = useNavigate();
  const notify = useToast();
  const ingredientsId = useId();
  const categories = useAsync(() => categoryApi.list(), []);
  const [form, setForm] = useState<FormState>(() => (recipe ? fromRecipe(recipe) : emptyForm()));
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const initial = useRef(JSON.stringify(recipe ? fromRecipe(recipe) : emptyForm()));
  const rowRefs = useRef(new Map<number, HTMLInputElement>());
  const focusRow = useRef<number | null>(null);
  const errorSummary = useRef<HTMLDivElement>(null);

  const strip = (f: FormState) => JSON.stringify({ ...f, ingredients: f.ingredients.map((i) => i.text) });
  const dirty = strip(form) !== strip(JSON.parse(initial.current));

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty || saving) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, saving]);

  // Move focus into a newly added ingredient row.
  useEffect(() => {
    if (focusRow.current === null) return;
    rowRefs.current.get(focusRow.current)?.focus();
    focusRow.current = null;
  });

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    const next = { ...form, [key]: value };
    setForm(next);
    // After the first submit, errors update as the user fixes them.
    if (submitted) setErrors(validate(next));
  };

  const addRow = (afterIndex = form.ingredients.length - 1) => {
    const added = row();
    focusRow.current = added.id;
    const list = [...form.ingredients];
    list.splice(afterIndex + 1, 0, added);
    set("ingredients", list);
  };
  const removeRow = (index: number) => {
    const list = form.ingredients.filter((_, i) => i !== index);
    set("ingredients", list.length ? list : [row()]);
  };
  const onRowKey = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addRow(index);
    } else if (e.key === "Backspace" && !form.ingredients[index].text && form.ingredients.length > 1) {
      e.preventDefault();
      // Focus the row above, or the new first row when removing the first one.
      focusRow.current = form.ingredients[index === 0 ? 1 : index - 1].id;
      removeRow(index);
    }
  };

  const macroKcal = Math.round(4 * Number(form.protein || 0) + 4 * Number(form.carbs || 0) + 9 * Number(form.fat || 0));
  const calories = Number(form.calories || 0);
  const macroMismatch = form.calories && macroKcal > 0 && Math.abs(macroKcal - calories) > Math.max(60, calories * 0.25);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    setSubmitted(true);
    setFormError(null);
    if (Object.keys(found).length) {
      requestAnimationFrame(() => errorSummary.current?.focus());
      return;
    }
    setSaving(true);
    try {
      const saved = recipe ? await recipeApi.update(recipe.id, toInput(form)) : await recipeApi.create(toInput(form));
      notify(recipe ? "Recipe updated." : "Recipe saved.");
      navigate(recipeHref(saved.id), { replace: true });
    } catch (err) {
      setSaving(false);
      setFormError((err as Error).message);
    }
  };

  const cancel = () => {
    if (dirty && !window.confirm("Discard your changes?")) return;
    if (window.history.length > 1) navigate(-1);
    else navigate("/recipes");
  };

  const errorCount = Object.keys(errors).length;

  return (
    <div className="mx-auto w-full max-w-2xl animate-enter px-gutter-md py-gutter-lg md:px-gutter-xl md:py-section">
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-gutter-lg md:gap-gutter-xl">
        <header className="border-b border-outline-variant pb-gutter-lg">
          <h1 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">{recipe ? "Edit recipe" : "Create a recipe"}</h1>
          <p className="mt-1 text-body-md text-on-surface-variant">
            {recipe ? `Update “${recipe.title}”.` : "Write down the ingredients, macros and steps so the whole week can use it."}
          </p>
        </header>

        {(errorCount > 0 || formError) && (
          <div
            ref={errorSummary}
            tabIndex={-1}
            role="alert"
            className="flex items-start gap-gutter-sm rounded-default bg-error-container px-gutter-md py-gutter-sm text-body-md text-error outline-none"
          >
            <AlertIcon size={20} className="mt-0.5 shrink-0" />
            {formError ?? `Please fix ${errorCount === 1 ? "1 field" : `${errorCount} fields`} below.`}
          </div>
        )}

        <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-3">
          <Field label="Recipe title" hint="Clear, searchable dish name." error={errors.title} className="sm:col-span-2">
            {(p) => (
              <TextInput {...p} maxLength={LIMITS.title + 20} placeholder="Lemon herb quinoa bowl" value={form.title} onChange={(e) => set("title", e.target.value)} />
            )}
          </Field>
          <Field label="Category" error={errors.categoryId}>
            {(p) => (
              <Select {...p} value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)} disabled={categories.loading}>
                <option value="">{categories.loading ? "Loading…" : "Choose…"}</option>
                {categories.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>

        <Field
          label={
            <span className="flex justify-between">
              Short description <span className="font-normal text-on-surface-variant">Optional</span>
            </span>
          }
          hint={`${form.description.length}/${LIMITS.description}`}
          error={errors.description}
        >
          {(p) => (
            <TextArea
              {...p}
              rows={2}
              placeholder="Bright, high-fiber lunch bowl with roasted chickpeas and lemon tahini."
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          )}
        </Field>

        <fieldset className="flex flex-col gap-gutter-sm" aria-describedby={errors.ingredients ? `${ingredientsId}-error` : `${ingredientsId}-hint`}>
          <div className="flex items-center justify-between">
            <legend className="font-label text-label-lg text-on-surface">Ingredients</legend>
            <Button variant="secondary" size="sm" onClick={() => addRow()}>
              <PlusIcon size={16} /> Add row
            </Button>
          </div>
          <ol className="flex flex-col gap-gutter-xs">
            {form.ingredients.map((item, i) => (
              <li key={item.id} className="flex animate-enter items-center gap-gutter-xs">
                <span className="w-5 shrink-0 text-right font-mono text-mono-sm text-on-surface-variant tabular-nums" aria-hidden="true">
                  {i + 1}
                </span>
                <input
                  ref={(el) => {
                    if (el) rowRefs.current.set(item.id, el);
                    else rowRefs.current.delete(item.id);
                  }}
                  aria-label={`Ingredient ${i + 1}`}
                  placeholder={i === 0 ? "150 g cooked quinoa" : "Next ingredient"}
                  value={item.text}
                  onChange={(e) => set("ingredients", form.ingredients.map((x) => (x.id === item.id ? { ...x, text: e.target.value } : x)))}
                  onKeyDown={(e) => onRowKey(e, i)}
                  className={controlClass(!!errors.ingredients && !item.text.trim(), "flex-1")}
                />
                <button
                  type="button"
                  onClick={() => removeRow(i)}
                  aria-label={`Remove ingredient ${i + 1}`}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-default border border-outline-variant text-on-surface-variant transition-colors duration-[120ms] hover:border-error hover:text-error"
                >
                  <CloseIcon size={18} />
                </button>
              </li>
            ))}
          </ol>
          {errors.ingredients ? (
            <p id={`${ingredientsId}-error`} className="text-label-md text-error">
              {errors.ingredients}
            </p>
          ) : (
            <p id={`${ingredientsId}-hint`} className="text-label-md text-on-surface-variant">
              Press Enter to add the next row. Empty rows are skipped.
            </p>
          )}
        </fieldset>

        <Field label="Instructions" hint="Put each step on its own line." error={errors.instructions}>
          {(p) => (
            <TextArea
              {...p}
              rows={5}
              placeholder={"Roast the chickpeas for 18 minutes.\nLayer quinoa, greens and chickpeas, then add the dressing."}
              value={form.instructions}
              onChange={(e) => set("instructions", e.target.value)}
            />
          )}
        </Field>

        <fieldset className="flex flex-col gap-gutter-sm">
          <legend className="mb-gutter-sm font-label text-label-lg text-on-surface">Nutrition per serving</legend>
          <div className="grid grid-cols-2 gap-gutter-md sm:grid-cols-4">
            {NUTRIENTS.map((n) => (
              <Field key={n.key} label={n.label} error={errors[n.key]}>
                {(p) => (
                  <UnitInput
                    {...p}
                    unit={n.unit}
                    min={0}
                    max={n.max}
                    step="any"
                    inputMode="decimal"
                    placeholder="0"
                    value={form[n.key]}
                    onChange={(e) => set(n.key, e.target.value)}
                  />
                )}
              </Field>
            ))}
          </div>
          <p className={`text-label-md ${macroMismatch ? "text-macro-carbs" : "text-on-surface-variant"}`} aria-live="polite">
            {macroKcal > 0
              ? `Protein, carbs and fat add up to about ${macroKcal} kcal${macroMismatch ? ". Check the calories or the macros." : "."}`
              : "Protein and carbs have 4 kcal per gram, fat has 9."}
          </p>
        </fieldset>

        {!recipe?.isSystem && (
          <div className="flex items-center justify-between gap-gutter-md rounded-xl border border-outline-variant bg-surface-container-low p-gutter-md">
            <div>
              <p className="font-label text-label-lg text-on-surface">Public recipe</p>
              <p className="text-body-md text-on-surface-variant">Let the NutriPrep community view this recipe and add it to their week.</p>
            </div>
            <Toggle id="recipe-public" checked={form.isPublic} onChange={(v) => set("isPublic", v)} label={<span className="sr-only">Make recipe public</span>} />
          </div>
        )}

        <div className="flex flex-col-reverse gap-gutter-sm border-t border-outline-variant pt-gutter-md sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={cancel} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : recipe ? "Save changes" : "Save recipe"}
          </Button>
        </div>
      </form>
    </div>
  );
}
