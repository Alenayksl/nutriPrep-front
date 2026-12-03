import { useState } from "react";
import { ApiError } from "../../api/client";
import { recipeApi } from "../../api/endpoints";
import type { Recipe } from "../../api/types";
import { canEditRecipe, PLANNER_ROLES, useAuth } from "../../auth/AuthContext";
import { useAsync } from "../../hooks/useAsync";
import { CloseIcon, EditIcon, LockIcon, TrashIcon } from "../icons";
import { Button, ButtonLink } from "../ui/Button";
import { ErrorState, Spinner } from "../ui/Feedback";
import { Toggle } from "../ui/Field";
import Modal from "../ui/Modal";
import { useToast } from "../ui/Toast";
import { AddToWeek } from "./AddToWeek";
import { RecipeArt } from "./RecipeArt";

interface Props {
  recipeId: number | null;
  onClose: () => void;
  /** Called after the recipe was changed or deleted, so the list can refresh. */
  onChanged: () => void;
  /** Where sign in should come back to. */
  returnTo: string;
}

/** Instructions are one text field: split into steps on line breaks, or on sentences when there are none. */
export const instructionSteps = (text: string) => {
  const lines = text.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  return lines.length > 1 ? lines : text.split(/(?<=[.!?])\s+(?=[A-Z0-9])/).map((s) => s.trim()).filter(Boolean);
};

export function RecipeDetailModal({ recipeId, onClose, onChanged, returnTo }: Props) {
  const { data: recipe, setData, loading, error, reload } = useAsync(
    () => (recipeId ? recipeApi.get(recipeId) : Promise.resolve(null)),
    [recipeId],
  );
  const notFound = error && !loading && /not found|couldn't find/i.test(error);

  return (
    <Modal open={recipeId !== null} title={recipe?.title ?? "Recipe"} onClose={onClose} size="lg" bare>
      {loading && !recipe ? (
        <Spinner label="Loading recipe…" />
      ) : error ? (
        <div className="flex flex-col gap-gutter-md p-gutter-lg">
          <ErrorState message={notFound ? "This recipe isn't available. It may be private or deleted." : error} onRetry={notFound ? undefined : reload} />
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      ) : recipe ? (
        <RecipeDetail
          key={recipe.id}
          recipe={recipe}
          onClose={onClose}
          onUpdated={(r) => {
            setData(r);
            onChanged();
          }}
          onDeleted={() => {
            onChanged();
            onClose();
          }}
          returnTo={returnTo}
        />
      ) : null}
    </Modal>
  );
}

interface DetailProps {
  recipe: Recipe;
  onClose: () => void;
  onUpdated: (r: Recipe) => void;
  onDeleted: () => void;
  returnTo: string;
}

function RecipeDetail({ recipe, onClose, onUpdated, onDeleted, returnTo }: DetailProps) {
  const { user } = useAuth();
  const notify = useToast();
  const [checked, setChecked] = useState<boolean[]>(() => recipe.ingredients.map(() => false));
  const [mode, setMode] = useState<"view" | "plan" | "delete">("view");
  const [busy, setBusy] = useState(false);
  const canEdit = canEditRecipe(user, recipe.authorId);
  const canPlan = !!user && PLANNER_ROLES.includes(user.role);
  const steps = instructionSteps(recipe.instructions);

  const toggleVisibility = async (isPublic: boolean) => {
    setBusy(true);
    try {
      const updated = await recipeApi.setVisibility(recipe.id, isPublic);
      onUpdated({ ...recipe, ...updated });
      notify(isPublic ? "Recipe is now public." : "Recipe is now private.");
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await recipeApi.remove(recipe.id);
      notify("Recipe deleted.");
      onDeleted();
    } catch (err) {
      setBusy(false);
      setMode("view");
      notify(err instanceof ApiError && err.status === 409 ? "This recipe is in someone's meal plan and can't be deleted." : (err as Error).message, "error");
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2">
      <div className="hidden bg-surface-container md:block">
        <RecipeArt recipe={recipe} className="h-full w-full rounded-none" />
      </div>

      <div className="flex flex-col gap-gutter-md p-gutter-lg">
        <header className="flex items-start justify-between gap-gutter-sm">
          <div className="flex min-w-0 items-start gap-gutter-md">
            <RecipeArt recipe={recipe} className="w-16 shrink-0 md:hidden" />
            <div className="min-w-0">
              <span className="inline-flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant">
                {recipe.category?.name ?? "Recipe"}
                {!recipe.isPublic && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2 py-0.5 text-label-sm text-on-surface">
                    <LockIcon size={12} /> Private
                  </span>
                )}
              </span>
              <h2 className="mt-0.5 font-title text-headline-md text-on-surface">{recipe.title}</h2>
              <p className="text-body-md text-on-surface-variant">
                by {recipe.author?.username ?? "NutriPrep"} · {recipe.savedCount ?? 0} saved
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close recipe"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-outline-variant hover:bg-surface-container"
          >
            <CloseIcon size={20} />
          </button>
        </header>

        {recipe.description && <p className="text-pretty text-body-md text-on-surface">{recipe.description}</p>}

        <dl className="grid grid-cols-4 gap-gutter-xs rounded-md border border-outline-variant bg-surface-container-low p-gutter-sm text-center">
          <Macro value={recipe.calories} label="kcal" />
          <Macro value={recipe.protein} label="protein" unit="g" dot="bg-macro-protein" />
          <Macro value={recipe.carbs} label="carbs" unit="g" dot="bg-macro-carbs" />
          <Macro value={recipe.fat} label="fat" unit="g" dot="bg-macro-fat" />
        </dl>

        {mode === "plan" ? (
          <AddToWeek recipe={recipe} onCancel={() => setMode("view")} onDone={() => setMode("view")} />
        ) : (
          <>
            <section className="flex flex-col gap-gutter-xs">
              <h3 className="font-label text-label-lg text-on-surface">
                Ingredients{" "}
                <span className="font-normal text-on-surface-variant tabular-nums">
                  ({checked.filter(Boolean).length}/{recipe.ingredients.length})
                </span>
              </h3>
              <ul>
                {recipe.ingredients.map((item, i) => (
                  <li key={i}>
                    <label className="flex min-h-9 cursor-pointer items-center gap-gutter-sm">
                      <input
                        type="checkbox"
                        checked={checked[i]}
                        onChange={() => setChecked((c) => c.map((v, j) => (j === i ? !v : v)))}
                        className="h-5 w-5 rounded-sm border-outline text-primary focus:ring-primary"
                      />
                      <span className={`text-body-md transition-colors duration-[120ms] ${checked[i] ? "text-outline line-through" : "text-on-surface"}`}>
                        {item}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>

            <section className="flex flex-col gap-gutter-xs">
              <h3 className="font-label text-label-lg text-on-surface">Instructions</h3>
              <ol className="flex list-inside list-decimal flex-col gap-1.5 text-pretty text-body-md text-on-surface-variant marker:font-label marker:text-on-surface">
                {steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </section>

            {canEdit && (
              <section aria-label="Manage recipe" className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant p-gutter-md">
                {!recipe.isSystem && (
                  <Toggle id={`public-${recipe.id}`} checked={recipe.isPublic} onChange={(v) => !busy && toggleVisibility(v)} label="Visible to the community" />
                )}
                {mode === "delete" ? (
                  <div role="alert" className="flex flex-col gap-gutter-sm">
                    <p className="text-body-md text-on-surface">Delete “{recipe.title}”? This can't be undone.</p>
                    <div className="flex gap-gutter-sm">
                      <Button variant="secondary" size="sm" onClick={() => setMode("view")} disabled={busy}>
                        Keep it
                      </Button>
                      <Button variant="danger" size="sm" onClick={remove} disabled={busy}>
                        {busy ? "Deleting…" : "Delete recipe"}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-gutter-sm">
                    <ButtonLink to={`/recipes/${recipe.id}/edit`} variant="secondary" size="sm">
                      <EditIcon size={16} /> Edit
                    </ButtonLink>
                    <Button variant="danger" size="sm" onClick={() => setMode("delete")}>
                      <TrashIcon size={16} /> Delete
                    </Button>
                  </div>
                )}
              </section>
            )}

            <footer className="mt-auto flex items-center gap-gutter-sm border-t border-outline-variant pt-gutter-md">
              {canPlan ? (
                <Button className="flex-1" onClick={() => setMode("plan")}>
                  Add to my week
                </Button>
              ) : !user ? (
                <ButtonLink to="/login" state={{ from: returnTo }} className="flex-1">
                  Sign in to plan this meal
                </ButtonLink>
              ) : (
                <p className="text-body-md text-on-surface-variant">Planning meals needs a member account.</p>
              )}
            </footer>
          </>
        )}
      </div>
    </div>
  );
}

function Macro({ value, label, unit = "", dot }: { value?: number | null; label: string; unit?: string; dot?: string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="font-label text-label-sm text-on-surface-variant">{label}</dt>
      <dd className="inline-flex items-center justify-center gap-1 font-title text-title-md text-on-surface tabular-nums">
        {dot && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />}
        {value != null ? `${Math.round(value)}${unit}` : "–"}
      </dd>
    </div>
  );
}
