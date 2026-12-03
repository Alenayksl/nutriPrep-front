import { Route, Routes } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout";
import PlaceholderPage from "./pages/PlaceholderPage";
import NotFoundPage from "./pages/NotFoundPage";

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<PlaceholderPage title="Eat well all week." />} />
        <Route path="recipes" element={<PlaceholderPage title="Recipes" />} />
        <Route path="recipes/new" element={<PlaceholderPage title="New recipe" />} />
        <Route path="recipes/:id/edit" element={<PlaceholderPage title="Edit recipe" />} />
        <Route path="planner" element={<PlaceholderPage title="Weekly planner" />} />
        <Route path="community" element={<PlaceholderPage title="Community" />} />
        <Route path="profile" element={<PlaceholderPage title="Profile" />} />
        <Route path="login" element={<PlaceholderPage title="Sign in" />} />
        <Route path="register" element={<PlaceholderPage title="Create account" />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
