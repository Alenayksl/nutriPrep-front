// Shapes returned by nutriPrep-api. See the API README for the full reference.

export type Role = "GUEST" | "MEMBER" | "ADMIN";

export const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export const MEAL_TYPES = ["Breakfast", "Lunch", "Dinner"] as const;
export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];
export type MealType = (typeof MEAL_TYPES)[number];

export const RECIPE_PRESETS = ["high-protein", "low-calorie", "high-carb", "low-fat"] as const;
export type RecipePresetName = (typeof RECIPE_PRESETS)[number];

export interface User {
  id: number;
  username: string | null;
  email: string;
  role: Role;
  isMealPlanPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: number;
  name: string;
  description?: string | null;
}

export interface Recipe {
  id: number;
  title: string;
  description?: string | null;
  ingredients: string[];
  instructions: string;
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
  isPublic: boolean;
  isSystem: boolean;
  categoryId: number;
  category?: Category;
  authorId: number;
  author?: { id: number; username: string | null };
  savedCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface RecipeInput {
  title: string;
  description?: string;
  ingredients: string[];
  instructions: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  isPublic?: boolean;
  categoryId: number;
}

export interface RecipePreset {
  name: RecipePresetName;
  description: string;
}

export interface Macros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MealPlanEntry {
  id: number;
  userId: number;
  recipeId: number;
  recipe: Recipe;
  dayOfWeek: DayOfWeek;
  mealType: MealType;
}

export interface MealPlanInput {
  recipeId: number;
  dayOfWeek: DayOfWeek;
  mealType: MealType;
}

export interface PlanDay {
  dayOfWeek: DayOfWeek;
  meals: Record<MealType, MealPlanEntry | null>;
  totals: Macros;
}

export interface WeeklyPlan {
  userId: number;
  isPublic: boolean;
  days: PlanDay[];
  weekTotals: Macros;
}

export interface PublicPlan {
  owner: { id: number; username: string | null };
  sharedAt: string;
  mealCount: number;
  days: PlanDay[];
  weekTotals: Macros;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paged<T> {
  data: T[];
  meta: PageMeta;
}

export interface RecipeQuery {
  page?: number;
  limit?: number;
  categoryId?: number;
  minCalories?: number;
  maxCalories?: number;
  minProtein?: number;
  maxProtein?: number;
  minCarbs?: number;
  maxCarbs?: number;
  minFat?: number;
  maxFat?: number;
  preset?: RecipePresetName[];
  sort?: "newest" | "popular";
  system?: boolean;
}
