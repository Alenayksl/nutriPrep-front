import { RECIPE_PRESETS, type RecipePresetName, type RecipeQuery } from "../../api/types";

// Filters live in the URL so a filtered list can be shared, bookmarked and restored with Back.
export interface RecipeFilters {
  categoryId?: number;
  preset: RecipePresetName[];
  maxCalories?: number;
  minProtein?: number;
  sort: "newest" | "popular";
  page: number;
}

/** Changed fields, or a function of the current filters that returns them. */
export type FilterPatch = Partial<RecipeFilters> | ((current: RecipeFilters) => Partial<RecipeFilters>);

export const CALORIE_RANGE = { min: 100, max: 1000, step: 50 } as const;
export const PAGE_SIZE = 12;

const positiveInt = (value: string | null) => {
  const n = Number(value);
  return value && Number.isInteger(n) && n > 0 ? n : undefined;
};

export function readFilters(params: URLSearchParams): RecipeFilters {
  const preset = (params.get("preset") ?? "")
    .split(",")
    .filter((p): p is RecipePresetName => (RECIPE_PRESETS as readonly string[]).includes(p));
  return {
    categoryId: positiveInt(params.get("category")),
    preset,
    maxCalories: positiveInt(params.get("maxCalories")),
    minProtein: positiveInt(params.get("minProtein")),
    sort: params.get("sort") === "popular" ? "popular" : "newest",
    page: positiveInt(params.get("page")) ?? 1,
  };
}

/** Writes filters back into the params, keeping unrelated keys (like the open recipe). */
export function writeFilters(params: URLSearchParams, f: RecipeFilters): URLSearchParams {
  const next = new URLSearchParams(params);
  const set = (key: string, value: string | number | undefined) => (value ? next.set(key, String(value)) : next.delete(key));
  set("category", f.categoryId);
  set("preset", f.preset.join(","));
  set("maxCalories", f.maxCalories);
  set("minProtein", f.minProtein);
  set("sort", f.sort === "popular" ? "popular" : undefined);
  set("page", f.page > 1 ? f.page : undefined);
  return next;
}

export const toQuery = (f: RecipeFilters): RecipeQuery => ({
  categoryId: f.categoryId,
  preset: f.preset,
  maxCalories: f.maxCalories,
  minProtein: f.minProtein,
  sort: f.sort,
  page: f.page,
  limit: PAGE_SIZE,
});

export const activeFilterCount = (f: RecipeFilters) =>
  (f.categoryId ? 1 : 0) + f.preset.length + (f.maxCalories ? 1 : 0) + (f.minProtein ? 1 : 0);
