import type { Recipe } from "../../api/types";
import { foodIcons, type FoodIconName } from "../icons";

// The API stores no photos, so each recipe gets a clay illustration picked from its category or macros.
const tint: Record<string, string> = {
  Breakfast: "bg-[#fef7e6]",
  Lunch: "bg-[#eef8f0]",
  Dinner: "bg-[#f1f3fb]",
  Snacks: "bg-[#fdf1ea]",
  Desserts: "bg-[#fbf0f3]",
  Soups: "bg-[#f3f6ec]",
};

export function recipeIcon(recipe: Pick<Recipe, "category" | "calories" | "protein" | "carbs" | "fat">): FoodIconName {
  const name = recipe.category?.name;
  if (name === "Breakfast" || name === "Lunch" || name === "Dinner") return name;
  if ((recipe.protein ?? 0) >= 25) return "high-protein";
  if ((recipe.carbs ?? 0) >= 50) return "high-carb";
  if ((recipe.fat ?? 99) <= 10) return "low-fat";
  return "low-calorie";
}

export function RecipeArt({ recipe, className = "" }: { recipe: Recipe; className?: string }) {
  const bg = tint[recipe.category?.name ?? ""] ?? "bg-surface-container";
  return (
    <div className={`flex aspect-square items-center justify-center overflow-hidden rounded-md ${bg} ${className}`} aria-hidden="true">
      <span className="flex w-[42%] transition-transform duration-[240ms] ease-bounce group-hover:scale-110 group-hover:-rotate-6 [&>svg]:h-auto [&>svg]:w-full">
        {foodIcons[recipeIcon(recipe)](88)}
      </span>
    </div>
  );
}
