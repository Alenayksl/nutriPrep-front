import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { ApiError } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import type { RedirectState } from "../../auth/guards";
import { AlertIcon } from "../../components/icons";
import { Button } from "../../components/ui/Button";
import { Field, TextInput } from "../../components/ui/Field";
import { PasswordInput } from "../../components/ui/PasswordInput";
import { useToast } from "../../components/ui/Toast";
import { AuthCard, EMAIL_RE } from "./AuthCard";

type Errors = Partial<Record<"email" | "password", string>>;

export default function LoginPage() {
  const { login } = useAuth();
  const notify = useToast();
  const state = useLocation().state as RedirectState | null;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = (): Errors => {
    const next: Errors = {};
    if (!email.trim()) next.email = "Enter your email address.";
    else if (!EMAIL_RE.test(email.trim())) next.email = "Enter a valid email address, like name@example.com.";
    if (!password) next.password = "Enter your password.";
    return next;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) return;
    setSubmitting(true);
    try {
      const me = await login(email.trim(), password);
      // GuestOnly sends the user back to the page they asked for (or the planner).
      notify(`Welcome back${me.username ? `, ${me.username}` : ""}.`);
    } catch (err) {
      setSubmitting(false);
      const status = err instanceof ApiError ? err.status : 0;
      setFormError(
        status === 400 || status === 401
          ? "That email and password don't match. Check them and try again."
          : (err as Error).message,
      );
    }
  };

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to plan your week and keep your recipes in one place."
      footer={
        <>
          New to NutriPrep?{" "}
          <Link to="/register" state={state} className="font-label text-label-lg text-on-surface underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      {state?.expired && !formError && (
        <p role="status" className="flex items-start gap-gutter-sm rounded-default bg-surface-container px-gutter-md py-gutter-sm text-body-md">
          <AlertIcon size={20} className="mt-0.5 shrink-0" />
          Your session ended. Please sign in again.
        </p>
      )}
      {formError && (
        <p role="alert" className="flex items-start gap-gutter-sm rounded-default bg-error-container px-gutter-md py-gutter-sm text-body-md text-error">
          <AlertIcon size={20} className="mt-0.5 shrink-0" />
          {formError}
        </p>
      )}
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-gutter-md">
        <Field label="Email" error={errors.email}>
          {(p) => (
            <TextInput {...p} type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          )}
        </Field>
        <Field label="Password" error={errors.password}>
          {(p) => <PasswordInput {...p} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <Button type="submit" disabled={submitting} className="mt-gutter-sm w-full">
          {submitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthCard>
  );
}
