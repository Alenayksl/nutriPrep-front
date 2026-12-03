import { Route, Routes } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout";
import { GuestOnly, RequireAuth, RequireRole } from "./auth/guards";
import { PLANNER_ROLES } from "./auth/AuthContext";
import PlaceholderPage from "./pages/PlaceholderPage";
import NotFoundPage from "./pages/NotFoundPage";
import HomePage from "./pages/home/HomePage";
import RecipesPage from "./pages/recipes/RecipesPage";
import RecipeFormPage from "./pages/recipe-form/RecipeFormPage";
import PlannerPage from "./pages/planner/PlannerPage";
import CommunityPage from "./pages/community/CommunityPage";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        {/* Public */}
        <Route index element={<HomePage />} />
        <Route path="recipes" element={<RecipesPage />} />
        <Route path="community" element={<CommunityPage />} />

        {/* Signed-out visitors only */}
        <Route element={<GuestOnly />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
        </Route>

        {/* Any signed-in user */}
        <Route element={<RequireAuth />}>
          <Route path="profile" element={<PlaceholderPage title="Profile" />} />

          {/* Members and admins: the API grants recipes:write and mealplans:* only to these roles */}
          <Route element={<RequireRole roles={PLANNER_ROLES} />}>
            <Route path="planner" element={<PlannerPage />} />
            <Route path="recipes/new" element={<RecipeFormPage />} />
            <Route path="recipes/:id/edit" element={<RecipeFormPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
