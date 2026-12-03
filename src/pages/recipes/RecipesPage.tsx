import { useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { categoryApi, recipeApi } from "../../api/endpoints";
import { useAuth } from "../../auth/AuthContext";
import { FilterIcon } from "../../components/icons";
import { RecipeCard, RecipeCardSkeleton } from "../../components/recipe/RecipeCard";
import { RecipeDetailModal } from "../../components/recipe/RecipeDetailModal";
import { Button } from "../../components/ui/Button";
import { EmptyState, ErrorState } from "../../components/ui/Feedback";
import Modal from "../../components/ui/Modal";
import { useAsync } from "../../hooks/useAsync";
import { FilterPanel } from "./FilterPanel";
import { activeFilterCount, readFilters, toQuery, writeFilters, type FilterPatch } from "./filters";

/** Marks history entries pushed by opening a recipe, so closing can go Back instead of stacking entries. */
interface OpenedState {
  openedFromList?: boolean;
}

export default function RecipesPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [sheetOpen, setSheetOpen] = useState(false);

  const filters = readFilters(params);
  const filterKey = writeFilters(new URLSearchParams(), filters).toString();
  const openId = Number(params.get("recipe")) || null;

  const categories = useAsync(() => categoryApi.list(), []);
  // The signed-in user also sees their own private recipes, so refetch when the user changes.
  const list = useAsync(() => recipeApi.list(toQuery(filters)), [filterKey, user?.id]);
  const recipes = list.data?.data ?? [];
  const meta = list.data?.meta;

  // Patches apply to the live URL, not this render's copy: router updates run in a transition, so a quick second
  // change (or the slider's delayed commit) would otherwise overwrite the first with stale values.
  const update = (patch: FilterPatch, replace = true) => {
    const current = new URLSearchParams(window.location.search);
    const live = readFilters(current);
    setParams(writeFilters(current, { ...live, ...(typeof patch === "function" ? patch(live) : patch) }), { replace });
  };
  const clearFilters = () => update({ categoryId: undefined, preset: [], maxCalories: undefined, minProtein: undefined, page: 1 });
  const goToPage = (page: number) => {
    update({ page }, false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openHref = (id: number) => {
    const next = new URLSearchParams(params);
    next.set("recipe", String(id));
    return `/recipes?${next}`;
  };
  const closeRecipe = () => {
    if ((location.state as OpenedState | null)?.openedFromList) navigate(-1);
    else {
      const next = new URLSearchParams(params);
      next.delete("recipe");
      setParams(next, { replace: true });
    }
  };

  const count = activeFilterCount(filters);
  const summary = list.loading && !list.data
    ? "Loading recipes…"
    : `${meta?.total ?? 0} ${meta?.total === 1 ? "recipe" : "recipes"}${count ? " matching your filters" : ""}.`;

  const panel = <FilterPanel filters={filters} categories={categories.data ?? []} onChange={update} />;

  return (
    <div className="mx-auto w-full max-w-7xl animate-enter px-gutter-md py-gutter-lg md:px-gutter-xl md:py-gutter-xl">
      <header className="mb-gutter-lg flex flex-wrap items-end justify-between gap-gutter-md border-b border-outline-variant pb-gutter-lg md:mb-gutter-xl">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">Recipes</h1>
          <p className="text-body-md text-on-surface-variant" aria-live="polite">
            {summary}
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-gutter-sm sm:w-auto">
          <div role="group" aria-label="Sort recipes" className="inline-flex rounded-full border border-outline-variant bg-surface-container p-1">
            {(["newest", "popular"] as const).map((sort) => (
              <button
                key={sort}
                type="button"
                aria-pressed={filters.sort === sort}
                onClick={() => update({ sort, page: 1 })}
                className={`min-h-9 rounded-full px-gutter-md font-label text-label-md transition-colors duration-[120ms] ${
                  filters.sort === sort ? "bg-surface text-on-surface shadow-sm" : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {sort === "newest" ? "Newest" : "Most saved"}
              </button>
            ))}
          </div>
          <Button variant="secondary" size="sm" className="ml-auto min-h-11 lg:hidden" onClick={() => setSheetOpen(true)}>
            <FilterIcon size={16} />
            Filters{count > 0 && <span className="ml-0.5 rounded-full bg-primary px-1.5 text-label-sm text-on-primary tabular-nums">{count}</span>}
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-[280px_1fr]">
        <aside aria-label="Filters" className="hidden rounded-xl border border-outline-variant bg-surface p-gutter-lg lg:sticky lg:top-24 lg:block">
          {panel}
          {count > 0 && (
            <Button variant="ghost" size="sm" className="mt-gutter-md w-full" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </aside>

        <section aria-label="Recipe results" aria-busy={list.loading}>
          {list.error ? (
            <ErrorState message={list.error} onRetry={list.reload} />
          ) : list.loading && !list.data ? (
            <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 sm:gap-gutter-lg xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <RecipeCardSkeleton key={i} />
              ))}
            </div>
          ) : recipes.length === 0 ? (
            <EmptyState title="No recipes match these filters">
              <p>Try a higher calorie limit or fewer goals.</p>
              {count > 0 && (
                <Button variant="secondary" size="sm" className="mt-gutter-md" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
            </EmptyState>
          ) : (
            <>
              <div
                className={`grid grid-cols-1 gap-gutter-md transition-opacity duration-[120ms] sm:grid-cols-2 sm:gap-gutter-lg xl:grid-cols-3 ${
                  list.loading ? "opacity-50" : ""
                }`}
              >
                {recipes.map((r) => (
                  <RecipeCard key={r.id} recipe={r} to={openHref(r.id)} state={{ openedFromList: true } satisfies OpenedState} headingLevel="h2" />
                ))}
              </div>
              {meta && meta.totalPages > 1 && (
                <nav aria-label="Pagination" className="mt-gutter-xl flex items-center justify-center gap-gutter-md">
                  <Button variant="secondary" size="sm" disabled={meta.page <= 1} onClick={() => goToPage(meta.page - 1)}>
                    Previous
                  </Button>
                  <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                    Page {meta.page} of {meta.totalPages}
                  </span>
                  <Button variant="secondary" size="sm" disabled={meta.page >= meta.totalPages} onClick={() => goToPage(meta.page + 1)}>
                    Next
                  </Button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>

      <Modal
        open={sheetOpen}
        title="Filter recipes"
        onClose={() => setSheetOpen(false)}
        footer={
          <>
            {count > 0 && (
              <Button variant="ghost" onClick={clearFilters}>
                Clear
              </Button>
            )}
            <Button className="flex-1 sm:flex-none" onClick={() => setSheetOpen(false)}>
              {list.loading ? "Show recipes" : `Show ${meta?.total ?? 0} ${meta?.total === 1 ? "recipe" : "recipes"}`}
            </Button>
          </>
        }
      >
        {panel}
      </Modal>

      <RecipeDetailModal
        recipeId={openId}
        onClose={closeRecipe}
        onChanged={list.reload}
        returnTo={location.pathname + location.search}
      />
    </div>
  );
}
