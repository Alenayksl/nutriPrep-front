import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { recipeApi, userApi } from "../../api/endpoints";
import { MEAL_TYPES, type Recipe } from "../../api/types";
import { PLANNER_ROLES, useAuth } from "../../auth/AuthContext";
import { PlusIcon } from "../../components/icons";
import { RecipeCard, RecipeCardSkeleton } from "../../components/recipe/RecipeCard";
import Avatar from "../../components/ui/Avatar";
import { Button, ButtonLink } from "../../components/ui/Button";
import { EmptyState, ErrorState } from "../../components/ui/Feedback";
import { Field, TextInput } from "../../components/ui/Field";
import Modal from "../../components/ui/Modal";
import { useToast } from "../../components/ui/Toast";
import { useAsync } from "../../hooks/useAsync";
import { AccountDetailsForm, ChangePasswordForm, Panel } from "./AccountForms";

const memberSince = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" });

/** The API can't filter by author, so page through user-made (non-system) recipes and keep the user's own. */
async function loadMyRecipes(userId: number): Promise<Recipe[]> {
  const mine: Recipe[] = [];
  for (let page = 1, pages = 1; page <= pages && page <= 10; page++) {
    const res = await recipeApi.list({ system: false, limit: 100, page });
    pages = res.meta.totalPages;
    mine.push(...res.data.filter((r) => r.authorId === userId));
  }
  return mine;
}

export default function ProfilePage() {
  const { user } = useAuth();
  const me = user!;
  const canPlan = PLANNER_ROLES.includes(me.role);
  const recipes = useAsync(() => loadMyRecipes(me.id), [me.id]);
  const plan = useAsync(() => (canPlan ? userApi.weeklyPlan(me.id) : Promise.resolve(null)), [me.id, canPlan]);
  const planned = plan.data?.days.reduce((n, d) => n + MEAL_TYPES.filter((m) => d.meals[m]).length, 0);

  return (
    <div className="mx-auto flex w-full max-w-3xl animate-enter flex-col gap-gutter-lg px-gutter-md py-gutter-lg md:gap-gutter-xl md:px-gutter-xl md:py-section">
      <section aria-label="Profile" className="flex flex-col items-center gap-gutter-lg border-b border-outline-variant pb-gutter-lg sm:flex-row sm:items-start sm:gap-gutter-xl md:pb-gutter-xl">
        <span className="sm:hidden">
          <Avatar name={me.username ?? me.email} size="lg" />
        </span>
        <span className="hidden sm:inline-flex">
          <Avatar name={me.username ?? me.email} size="xl" />
        </span>
        <div className="flex flex-1 flex-col gap-gutter-sm text-center sm:text-left">
          <div>
            <h1 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">
              {me.username ?? "NutriPrep member"}
              <span className="ml-gutter-sm inline-block rounded-full bg-surface-container px-2.5 py-0.5 align-middle font-label text-label-md text-on-surface-variant">
                {me.role === "ADMIN" ? "Admin" : me.role === "MEMBER" ? "Member" : "Guest"}
              </span>
            </h1>
            <p className="break-all text-body-md text-on-surface-variant">{me.email}</p>
            <p className="font-label text-label-md text-on-surface-variant">Member since {memberSince.format(new Date(me.createdAt))}</p>
          </div>
          <dl className="flex items-center justify-center gap-gutter-xl pt-gutter-xs sm:justify-start">
            <Stat value={recipes.data?.length} label="recipes" />
            {canPlan && <Stat value={planned} label="planned meals" />}
            {canPlan && <Stat value={plan.data ? (plan.data.isPublic ? "Shared" : "Private") : undefined} label="week" />}
          </dl>
        </div>
      </section>

      <section aria-labelledby="my-recipes" className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-md">
          <h2 id="my-recipes" className="font-title text-title-lg text-on-surface">
            My recipes
          </h2>
          {canPlan && (
            <ButtonLink to="/recipes/new" variant="secondary" size="sm" className="min-h-11">
              <PlusIcon size={16} /> New recipe
            </ButtonLink>
          )}
        </div>
        {recipes.error ? (
          <ErrorState message={recipes.error} onRetry={recipes.reload} />
        ) : recipes.loading ? (
          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
            <RecipeCardSkeleton />
            <RecipeCardSkeleton />
          </div>
        ) : recipes.data?.length ? (
          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
            {recipes.data.map((r) => (
              <RecipeCard key={r.id} recipe={r} />
            ))}
          </div>
        ) : (
          <EmptyState title="No recipes yet">
            {canPlan ? "Write down a dish you cook often. You can keep it private." : "Member accounts can write recipes."}
          </EmptyState>
        )}
      </section>

      <Panel title="Account details">
        <AccountDetailsForm key={`${me.username}|${me.email}`} user={me} />
      </Panel>

      <Panel title="Change password">
        <ChangePasswordForm user={me} />
      </Panel>

      <DeleteAccount />
    </div>
  );
}

function Stat({ value, label }: { value?: number | string; label: string }) {
  return (
    <div className="flex flex-col-reverse items-center sm:flex-row-reverse sm:items-baseline sm:gap-1">
      <dt className="text-body-md text-on-surface-variant">{label}</dt>
      <dd className="font-title text-title-lg text-on-surface tabular-nums">{value ?? "–"}</dd>
    </div>
  );
}

function DeleteAccount() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const notify = useToast();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const matches = typed.trim().toLowerCase() === user!.email;

  const remove = async () => {
    setDeleting(true);
    setError(null);
    try {
      await userApi.remove(user!.id);
      await logout();
      notify("Your account was deleted.");
      navigate("/", { replace: true });
    } catch (err) {
      setDeleting(false);
      setError((err as Error).message);
    }
  };

  return (
    <Panel title="Delete account" description="Removes your account, your recipes and your weekly plan. This can't be undone." tone="danger">
      <div>
        <Button variant="danger" onClick={() => setOpen(true)}>
          Delete my account
        </Button>
      </div>
      <Modal
        open={open}
        title="Delete your account?"
        size="sm"
        onClose={() => {
          setOpen(false);
          setTyped("");
          setError(null);
        }}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={deleting}>
              Keep my account
            </Button>
            <Button variant="danger" onClick={remove} disabled={!matches || deleting}>
              {deleting ? "Deleting…" : "Delete forever"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-gutter-md">
          <p className="text-body-md text-on-surface">
            Your recipes, weekly plan and shared week will be removed. Type <strong className="break-all">{user!.email}</strong> to confirm.
          </p>
          <Field label="Your email">
            {(p) => <TextInput {...p} type="email" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />}
          </Field>
          {error && (
            <p role="alert" className="text-body-md text-error">
              {error}
            </p>
          )}
        </div>
      </Modal>
    </Panel>
  );
}
