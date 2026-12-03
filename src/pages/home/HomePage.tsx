import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { recipeApi } from "../../api/endpoints";
import { RECIPE_PRESETS, type RecipePresetName } from "../../api/types";
import { ArrowRightIcon, CalendarIcon, ChartIcon, UsersIcon } from "../../components/icons";
import { RecipeCard, RecipeCardSkeleton } from "../../components/recipe/RecipeCard";
import { ButtonLink, ClayButton } from "../../components/ui/Button";
import { EmptyState, ErrorState } from "../../components/ui/Feedback";
import { useToast } from "../../components/ui/Toast";
import { useAsync } from "../../hooks/useAsync";

export const GOAL_LABELS: Record<RecipePresetName, string> = {
  "high-protein": "High protein",
  "low-calorie": "Low calorie",
  "high-carb": "High carb",
  "low-fat": "Low fat",
};

export default function HomePage() {
  const notify = useToast();
  const [goals, setGoals] = useState<RecipePresetName[]>([]);
  const { data, loading, error, reload } = useAsync(() => recipeApi.popular({ limit: 4, preset: goals }), [goals.join(",")]);
  const recipes = data?.data ?? [];
  const recipesLink = goals.length ? `/recipes?preset=${goals.join(",")}` : "/recipes";

  const toggleGoal = (goal: RecipePresetName) => {
    const on = !goals.includes(goal);
    setGoals((g) => (on ? [...g, goal] : g.filter((x) => x !== goal)));
    notify(`${on ? "Filtered by" : "Cleared"} ${GOAL_LABELS[goal].toLowerCase()}`);
  };

  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-7xl animate-enter px-gutter-md pt-gutter-xl pb-gutter-lg text-center md:px-gutter-xl md:pt-section md:pb-gutter-xl">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-gutter-md md:gap-gutter-lg">
          <h1 className="text-balance font-display text-display-lg-mobile text-on-surface sm:text-headline-lg md:text-display-lg">Eat well all week.</h1>
          <p className="max-w-xl text-pretty text-body-md text-on-surface-variant md:text-body-lg">
            Browse balanced recipes, map out Breakfast, Lunch, and Dinner from Monday to Sunday, and share your weekly plan with a calm
            community.
          </p>
          <div className="flex w-full flex-col items-stretch gap-gutter-sm pt-gutter-xs sm:w-auto sm:flex-row sm:items-center sm:gap-gutter-md">
            <ButtonLink to="/planner">Start planning</ButtonLink>
            <ButtonLink to={recipesLink} variant="secondary">
              Browse recipes
            </ButtonLink>
          </div>
        </div>

        {/* Goal filters: a swipeable row on phones, a centered row on larger screens. */}
        <div
          role="group"
          aria-label="Filter popular recipes by nutrition goal"
          className="-mx-gutter-md mt-gutter-lg flex gap-gutter-sm overflow-x-auto px-gutter-md pt-gutter-xs pb-gutter-sm [scrollbar-width:none] md:mx-0 md:mt-gutter-xl md:flex-wrap md:justify-center md:gap-gutter-md md:overflow-visible md:px-0"
        >
          {RECIPE_PRESETS.map((goal) => (
            <ClayButton key={goal} icon={goal} label={GOAL_LABELS[goal]} pressed={goals.includes(goal)} onClick={() => toggleGoal(goal)} />
          ))}
        </div>
      </section>

      {/* Popular this week */}
      <section aria-labelledby="popular-heading" className="mx-auto max-w-7xl border-t border-outline-variant px-gutter-md py-gutter-xl md:px-gutter-xl">
        <div className="mb-gutter-lg flex items-end justify-between gap-gutter-md">
          <div>
            <h2 id="popular-heading" className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">
              Popular this week
            </h2>
            <p className="text-body-md text-on-surface-variant">
              {goals.length ? `Most saved ${goals.map((g) => GOAL_LABELS[g].toLowerCase()).join(" + ")} recipes.` : "Most saved recipes by NutriPrep planners."}
            </p>
          </div>
          <Link to={recipesLink} className="inline-flex min-h-11 shrink-0 items-center gap-gutter-xs font-label text-label-lg text-on-surface hover:underline">
            <span className="hidden sm:inline">View all recipes</span>
            <span className="sm:hidden">See all</span>
            <ArrowRightIcon size={16} />
          </Link>
        </div>

        <div aria-live="polite" aria-busy={loading}>
          {error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : loading && !data ? (
            <div className="grid grid-cols-1 gap-gutter-lg sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, i) => (
                <RecipeCardSkeleton key={i} />
              ))}
            </div>
          ) : recipes.length === 0 ? (
            <EmptyState title="No recipes match all of these goals">Try turning one of the goals off.</EmptyState>
          ) : (
            <div className={`grid grid-cols-1 gap-gutter-lg sm:grid-cols-2 lg:grid-cols-4 transition-opacity duration-[120ms] ${loading ? "opacity-50" : ""}`}>
              {recipes.map((r) => (
                <RecipeCard key={r.id} recipe={r} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Features */}
      <section aria-label="What you can do" className="mx-auto max-w-7xl border-t border-outline-variant px-gutter-md py-gutter-xl md:px-gutter-xl md:py-section">
        <div className="grid grid-cols-1 gap-gutter-sm md:grid-cols-3 md:gap-gutter-lg">
          <Feature icon={<CalendarIcon size={20} />} title="21-meal weekly grid" to="/planner">
            Plan Breakfast, Lunch, and Dinner across Monday to Sunday with live daily calorie totals.
          </Feature>
          <Feature icon={<ChartIcon size={20} />} title="Macro-clear recipes" to="/recipes">
            Filter by protein floor, calorie ceiling, or nutrition goal, with clean ingredient checklists.
          </Feature>
          <Feature icon={<UsersIcon size={20} />} title="Community weeks" to="/community">
            Publish your weekly plan with one toggle and explore real 21-meal routines shared by other members.
          </Feature>
        </div>
      </section>
    </>
  );
}

function Feature({ icon, title, to, children }: { icon: ReactNode; title: string; to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="group flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-container-low p-gutter-md transition-colors duration-[120ms] hover:border-primary md:p-gutter-lg"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant bg-surface text-on-surface transition-transform duration-[240ms] ease-bounce group-hover:-rotate-6">
        {icon}
      </span>
      <h3 className="font-title text-title-md text-on-surface md:text-title-lg">{title}</h3>
      <p className="text-pretty text-body-md text-on-surface-variant">{children}</p>
    </Link>
  );
}
