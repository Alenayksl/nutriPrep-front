import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { mealPlanApi, userApi } from "../../api/endpoints";
import { MEAL_TYPES, type PublicPlan } from "../../api/types";
import { PLANNER_ROLES, useAuth } from "../../auth/AuthContext";
import { recipeHref } from "../../components/recipe/RecipeCard";
import { Button, ButtonLink } from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import { useToast } from "../../components/ui/Toast";
import { kcal } from "../planner/week";
import { ownerName, planAverages } from "./planStats";

/** Full shared week, with "Copy to my week" for members. */
export function WeekModal({ plan, onClose }: { plan: PublicPlan | null; onClose: () => void }) {
  const { user } = useAuth();
  const location = useLocation();
  const notify = useToast();
  const [step, setStep] = useState<"view" | "confirm" | "copying">("view");
  const [overwrites, setOverwrites] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setStep("view");
    setError(null);
    onClose();
  };

  if (!plan) return null;

  const isMine = user?.id === plan.owner.id;
  const canCopy = !!user && PLANNER_ROLES.includes(user.role) && !isMine;
  const entries = plan.days.flatMap((d) => MEAL_TYPES.map((m) => d.meals[m]).filter((e) => e !== null));
  const avg = planAverages(plan);

  // First check what would be replaced, then copy slot by slot (update where the slot is taken).
  const prepareCopy = async () => {
    setError(null);
    try {
      const mine = await userApi.weeklyPlan(user!.id);
      const taken = entries.filter((e) => {
        const existing = mine.days.find((d) => d.dayOfWeek === e.dayOfWeek)?.meals[e.mealType];
        return existing && existing.recipeId !== e.recipeId;
      }).length;
      setOverwrites(taken);
      if (taken === 0) await copy();
      else setStep("confirm");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const copy = async () => {
    setStep("copying");
    setError(null);
    try {
      const mine = await userApi.weeklyPlan(user!.id);
      let copied = 0;
      for (const e of entries) {
        const existing = mine.days.find((d) => d.dayOfWeek === e.dayOfWeek)?.meals[e.mealType];
        const body = { recipeId: e.recipeId, dayOfWeek: e.dayOfWeek, mealType: e.mealType };
        if (existing?.recipeId === e.recipeId) continue;
        if (existing) await mealPlanApi.update(existing.id, body);
        else await mealPlanApi.create(body);
        copied++;
      }
      notify(copied ? `Copied ${copied} ${copied === 1 ? "meal" : "meals"} to your week.` : "Your week already has these meals.");
      close();
    } catch (err) {
      setStep("view");
      setError(`Copying stopped: ${(err as Error).message}`);
    }
  };

  return (
    <Modal
      open
      title={`${ownerName(plan)}'s week`}
      onClose={close}
      footer={
        step === "confirm" ? (
          <div className="flex w-full flex-col gap-gutter-sm">
            <p className="text-body-md text-on-surface" role="alert">
              This replaces {overwrites} {overwrites === 1 ? "meal" : "meals"} already in your week. Continue?
            </p>
            <div className="flex justify-end gap-gutter-sm">
              <Button variant="secondary" onClick={() => setStep("view")}>
                Cancel
              </Button>
              <Button onClick={copy}>Replace and copy</Button>
            </div>
          </div>
        ) : canCopy ? (
          <Button onClick={prepareCopy} disabled={step === "copying"}>
            {step === "copying" ? "Copying…" : "Copy to my week"}
          </Button>
        ) : isMine ? (
          <ButtonLink to="/planner">Edit in planner</ButtonLink>
        ) : !user ? (
          <ButtonLink to="/login" state={{ from: location.pathname + location.search }}>
            Sign in to copy this week
          </ButtonLink>
        ) : null
      }
    >
      <div className="flex flex-col gap-gutter-md">
        <p className="text-body-md text-on-surface-variant">
          {plan.mealCount} of 21 meals · {kcal(avg.calories)}/day · {Math.round(avg.protein)}g protein/day
        </p>
        {error && (
          <p role="alert" className="text-body-md text-error">
            {error}
          </p>
        )}
        {plan.days.map((day) => {
          const meals = MEAL_TYPES.map((m) => day.meals[m]).filter((e) => e !== null);
          if (!meals.length) return null;
          return (
            <section key={day.dayOfWeek} aria-label={day.dayOfWeek} className="flex flex-col gap-1.5">
              <h3 className="flex justify-between font-label text-label-lg text-on-surface">
                {day.dayOfWeek}
                <span className="font-normal text-on-surface-variant tabular-nums">{kcal(day.totals.calories)}</span>
              </h3>
              {meals.map((e) => (
                <Link
                  key={e.id}
                  to={recipeHref(e.recipeId)}
                  className="flex items-center justify-between gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-low p-3 text-body-md transition-colors duration-[120ms] hover:border-primary"
                >
                  <span className="text-on-surface-variant">{e.mealType}</span>
                  <span className="text-right font-semibold text-on-surface">{e.recipe.title}</span>
                </Link>
              ))}
            </section>
          );
        })}
      </div>
    </Modal>
  );
}
