import { api, apiRaw } from "./client";
import type {
  Category,
  MealPlanEntry,
  MealPlanInput,
  Paged,
  PublicPlan,
  Recipe,
  RecipeInput,
  RecipePreset,
  RecipeQuery,
  User,
  WeeklyPlan,
} from "./types";

export const authApi = {
  me: () => api<User>("/auth/me"),
  register: (body: { username: string; email: string; password: string }) =>
    api<User>("/users/register", { method: "POST", body }),
};

export const userApi = {
  update: (id: number, body: Partial<{ username: string; email: string; password: string }>) =>
    api<User>(`/users/${id}`, { method: "PUT", body }),
  remove: (id: number) => api<void>(`/users/${id}`, { method: "DELETE" }),
  weeklyPlan: (id: number) => api<WeeklyPlan>(`/users/${id}/mealplans/weekly`),
  setPlanVisibility: (id: number, isPublic: boolean) =>
    api<{ userId: number; isPublic: boolean; sharedAt: string | null }>(`/users/${id}/mealplans/visibility`, {
      method: "PUT",
      body: { isPublic },
    }),
};

export const categoryApi = {
  list: () => api<Category[]>("/categories"),
};

export const recipeApi = {
  list: (query: RecipeQuery = {}) => apiRaw<Paged<Recipe>>("/recipes", { query }),
  popular: (query: RecipeQuery = {}) => apiRaw<Paged<Recipe>>("/recipes/popular", { query }),
  presets: () => api<RecipePreset[]>("/recipes/presets"),
  get: (id: number) => api<Recipe>(`/recipes/${id}`),
  create: (body: RecipeInput) => api<Recipe>("/recipes", { method: "POST", body }),
  update: (id: number, body: RecipeInput) => api<Recipe>(`/recipes/${id}`, { method: "PUT", body }),
  setVisibility: (id: number, isPublic: boolean) =>
    api<Recipe>(`/recipes/${id}/visibility`, { method: "PUT", body: { isPublic } }),
  remove: (id: number) => api<void>(`/recipes/${id}`, { method: "DELETE" }),
};

export const mealPlanApi = {
  create: (body: MealPlanInput) => api<MealPlanEntry>("/mealplans", { method: "POST", body }),
  update: (id: number, body: MealPlanInput) => api<MealPlanEntry>(`/mealplans/${id}`, { method: "PUT", body }),
  remove: (id: number) => api<void>(`/mealplans/${id}`, { method: "DELETE" }),
  publicPlans: (page = 1, limit = 20) => apiRaw<Paged<PublicPlan>>("/mealplans/public", { query: { page, limit } }),
  publicPlan: (userId: number) => api<PublicPlan>(`/mealplans/public/${userId}`),
};
