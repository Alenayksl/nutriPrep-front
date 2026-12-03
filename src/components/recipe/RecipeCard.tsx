import { Link } from "react-router-dom";
import type { Recipe } from "../../api/types";
import { KcalPill, MacroPill } from "../ui/MacroPill";
import { RecipeArt } from "./RecipeArt";

/** Link target for a recipe; the recipes page opens it in its detail modal. */
export const recipeHref = (id: number) => `/recipes?recipe=${id}`;

/** The two macros worth showing on a small card: protein always, then the larger of carbs and fat. */
const secondMacro = (r: Recipe) =>
  (r.carbs ?? 0) >= (r.fat ?? 0) * 2 ? "carbs" : "fat";

interface RecipeCardProps {
  recipe: Recipe;
  /** Where the card links; defaults to the recipe's detail on the recipes page. */
  to?: string;
  state?: unknown;
  headingLevel?: "h2" | "h3";
}

export function RecipeCard({ recipe, to, state, headingLevel: Heading = "h3" }: RecipeCardProps) {
  const second = secondMacro(recipe);
  return (
    // Phones: compact row with a small illustration. sm and up: tall card like the design.
    <article className="group relative flex gap-gutter-md rounded-xl border border-outline-variant bg-surface p-gutter-sm transition duration-[240ms] ease-surface-enter hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(10,10,10,0.06)] sm:flex-col sm:p-gutter-md">
      <RecipeArt
        recipe={recipe}
        className="w-24 shrink-0 self-start sm:w-full"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-gutter-sm sm:gap-gutter-md">
        <div className="flex flex-1 flex-col gap-gutter-xs">
          {recipe.category && (
            <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
              {recipe.category.name}
            </span>
          )}
          <Heading className="font-title text-title-md text-on-surface">
            {/* The stretched link makes the whole card clickable while keeping one tab stop. */}
            <Link
              to={to ?? recipeHref(recipe.id)}
              state={state}
              className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-primary"
            >
              {recipe.title}
            </Link>
          </Heading>
          <p className="text-body-md text-on-surface-variant">
            by {recipe.author?.username ?? "NutriPrep"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <KcalPill value={recipe.calories} />
          <MacroPill kind="protein" grams={recipe.protein} />
          <MacroPill kind={second} grams={recipe[second]} />
        </div>
        <div className="hidden items-center justify-between border-t border-outline-variant pt-gutter-sm sm:flex font-label text-label-md text-on-surface-variant tabular-nums">
          <span>{recipe.savedCount ?? 0} saved</span>
          <span
            className="font-semibold text-on-surface group-hover:underline"
            aria-hidden="true"
          >
            Open
          </span>
        </div>
      </div>
    </article>
  );
}

export function RecipeCardSkeleton() {
  return (
    <div
      className="flex animate-pulse gap-gutter-md rounded-xl border border-outline-variant p-gutter-sm sm:flex-col sm:p-gutter-md"
      aria-hidden="true"
    >
      <div className="aspect-square w-24 shrink-0 rounded-md bg-surface-container sm:w-full" />
      <div className="h-4 w-3/4 rounded bg-surface-container" />
      <div className="h-3 w-1/2 rounded bg-surface-container" />
      <div className="h-6 w-2/3 rounded-full bg-surface-container" />
    </div>
  );
}
