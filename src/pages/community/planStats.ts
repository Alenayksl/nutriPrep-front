import { MEAL_TYPES, type PlanDay, type PublicPlan } from "../../api/types";

export const plannedDays = (days: PlanDay[]) => days.filter((d) => MEAL_TYPES.some((m) => d.meals[m])).length;

/** Daily averages across days that have at least one meal. */
export function planAverages(plan: PublicPlan) {
  const n = plannedDays(plan.days) || 1;
  return {
    calories: plan.weekTotals.calories / n,
    protein: plan.weekTotals.protein / n,
  };
}

export const ownerName = (plan: PublicPlan) => plan.owner.username ?? `Member ${plan.owner.id}`;

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
export const sharedOn = (iso: string) => dateFormat.format(new Date(iso));
