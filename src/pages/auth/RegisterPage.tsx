import { useId, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { ApiError } from "../../api/client";
import { authApi } from "../../api/endpoints";
import { useAuth } from "../../auth/AuthContext";
import type { RedirectState } from "../../auth/guards";
import { AlertIcon } from "../../components/icons";
import { Button } from "../../components/ui/Button";
import { Field, TextInput } from "../../components/ui/Field";
import Modal from "../../components/ui/Modal";
import { PasswordInput, StrengthMeter } from "../../components/ui/PasswordInput";
import { useToast } from "../../components/ui/Toast";
import { AuthCard, EMAIL_RE } from "./AuthCard";

type Key = "name" | "email" | "password" | "confirm" | "terms";
type Errors = Partial<Record<Key, string>>;

export default function RegisterPage() {
  const { login } = useAuth();
  const notify = useToast();
  const state = useLocation().state as RedirectState | null;
  const termsId = useId();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [agreed, setAgreed] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const validate = (): Errors => {
    const next: Errors = {};
    const name = form.name.trim();
    if (!name) next.name = "Enter the name other cooks will see.";
    else if (name.length > 40) next.name = "Keep your name under 40 characters.";
    if (!form.email.trim()) next.email = "Enter your email address.";
    else if (!EMAIL_RE.test(form.email.trim())) next.email = "Enter a valid email address, like name@example.com.";
    if (form.password.length < 8) next.password = "Use at least 8 characters.";
    if (!form.confirm) next.confirm = "Type your password again.";
    else if (form.confirm !== form.password) next.confirm = "The passwords don't match.";
    if (!agreed) next.terms = "Please agree to the Terms of Service to continue.";
    return next;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) return;
    setSubmitting(true);
    const email = form.email.trim();
    try {
      await authApi.register({ username: form.name.trim(), email, password: form.password });
    } catch (err) {
      setSubmitting(false);
      if (err instanceof ApiError && err.status === 409) setErrors({ email: "This email already has an account. Try signing in." });
      else setFormError((err as Error).message);
      return;
    }
    try {
      await login(email, form.password);
      notify("Your account is ready. Welcome to NutriPrep!");
    } catch {
      // The account exists; only the automatic sign in failed.
      setSubmitting(false);
      setFormError("Your account was created, but we couldn't sign you in. Please sign in.");
    }
  };

  return (
    <AuthCard
      title="Create your account"
      subtitle="Plan your week and share recipes in one calm space."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" state={state} className="font-label text-label-lg text-on-surface underline underline-offset-4">
            Sign in
          </Link>
        </>
      }
    >
      {formError && (
        <p role="alert" className="flex items-start gap-gutter-sm rounded-default bg-error-container px-gutter-md py-gutter-sm text-body-md text-error">
          <AlertIcon size={20} className="mt-0.5 shrink-0" />
          {formError}
        </p>
      )}
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-gutter-md">
        <Field label="Name" error={errors.name}>
          {(p) => <TextInput {...p} autoComplete="nickname" maxLength={60} placeholder="Ada Cook" value={form.name} onChange={set("name")} />}
        </Field>
        <Field label="Email" error={errors.email}>
          {(p) => (
            <TextInput {...p} type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" value={form.email} onChange={set("email")} />
          )}
        </Field>
        <Field label="Password" hint="At least 8 characters. Mix letters, numbers and symbols for a stronger password." error={errors.password}>
          {(p) => (
            <div className="flex flex-col gap-gutter-sm">
              <PasswordInput {...p} autoComplete="new-password" value={form.password} onChange={set("password")} />
              <StrengthMeter password={form.password} />
            </div>
          )}
        </Field>
        <Field label="Confirm password" error={errors.confirm}>
          {(p) => <PasswordInput {...p} autoComplete="new-password" value={form.confirm} onChange={set("confirm")} />}
        </Field>

        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-start gap-gutter-sm">
            <input
              id={termsId}
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              aria-label="I agree to the Terms of Service and Privacy Policy"
              aria-invalid={!!errors.terms}
              aria-describedby={errors.terms ? `${termsId}-error` : undefined}
              className={`mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded-sm text-primary focus:ring-primary ${errors.terms ? "border-error" : "border-outline"}`}
            />
            <p className="text-body-md text-on-surface-variant">
              <label htmlFor={termsId} className="cursor-pointer">I agree to the </label>
              <button type="button" onClick={() => setTermsOpen(true)} className="font-label text-label-lg text-on-surface underline underline-offset-4">
                Terms of Service
              </button>
              <label htmlFor={termsId} className="cursor-pointer"> and Privacy Policy.</label>
            </p>
          </div>
          {errors.terms && (
            <p id={`${termsId}-error`} className="text-label-md text-error">
              {errors.terms}
            </p>
          )}
        </div>

        <Button type="submit" disabled={submitting} className="mt-gutter-sm w-full">
          {submitting ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <Modal
        open={termsOpen}
        title="Terms of Service"
        size="sm"
        onClose={() => setTermsOpen(false)}
        footer={
          <Button
            className="w-full"
            onClick={() => {
              setAgreed(true);
              setErrors((er) => ({ ...er, terms: undefined }));
              setTermsOpen(false);
            }}
          >
            I understand
          </Button>
        }
      >
        <div className="flex flex-col gap-gutter-md text-body-md text-on-surface-variant">
          <p>NutriPrep helps you organize recipes and weekly meal plans. Nutrition figures are estimates for personal planning.</p>
          <p>Recipes you mark as public may be viewed and saved by other community members.</p>
          <p>Your weekly plan stays private unless you choose to share it from your profile.</p>
        </div>
      </Modal>
    </AuthCard>
  );
}
