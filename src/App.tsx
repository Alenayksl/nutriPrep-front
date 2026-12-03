import { Route, Routes } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout";
import { GuestOnly, RequireAuth, RequireRole } from "./auth/guards";
import { PLANNER_ROLES } from "./auth/AuthContext";
import PlaceholderPage from "./pages/PlaceholderPage";
import NotFoundPage from "./pages/NotFoundPage";

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        {/* Public */}
        <Route index element={<PlaceholderPage title="Eat well all week." />} />
        <Route path="recipes" element={<PlaceholderPage title="Recipes" />} />
        <Route path="community" element={<PlaceholderPage title="Community" />} />

        {/* Signed-out visitors only */}
        <Route element={<GuestOnly />}>
          <Route path="login" element={<PlaceholderPage title="Sign in" />} />
          <Route path="register" element={<PlaceholderPage title="Create account" />} />
        </Route>

        {/* Any signed-in user */}
        <Route element={<RequireAuth />}>
          <Route path="profile" element={<PlaceholderPage title="Profile" />} />

          {/* Members and admins: the API grants recipes:write and mealplans:* only to these roles */}
          <Route element={<RequireRole roles={PLANNER_ROLES} />}>
            <Route path="planner" element={<PlaceholderPage title="Weekly planner" />} />
            <Route path="recipes/new" element={<PlaceholderPage title="New recipe" />} />
            <Route path="recipes/:id/edit" element={<PlaceholderPage title="Edit recipe" />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
