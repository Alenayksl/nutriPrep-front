import { useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { ApiError, loginWithPassword } from "../../api/client";
import { userApi } from "../../api/endpoints";
import type { User } from "../../api/types";
import { useAuth } from "../../auth/AuthContext";
import { Button } from "../../components/ui/Button";
import { Field, TextInput } from "../../components/ui/Field";
import { PasswordInput, StrengthMeter } from "../../components/ui/PasswordInput";
import { useToast } from "../../components/ui/Toast";
import { EMAIL_RE } from "../auth/AuthCard";

export function Panel({ title, description, children, tone = "default" }: { title: string; description?: string; children: ReactNode; tone?: "default" | "danger" }) {
  return (
    <section
      aria-label={title}
      className={`flex flex-col gap-gutter-md rounded-xl border bg-surface p-gutter-md md:p-gutter-lg ${tone === "danger" ? "border-error/30" : "border-outline-variant"}`}
    >
      <div>
        <h2 className={`font-title text-title-lg ${tone === "danger" ? "text-error" : "text-on-surface"}`}>{title}</h2>
        {description && <p className="text-body-md text-on-surface-variant">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/** Name and email. Sends only the fields that changed. */
export function AccountDetailsForm({ user }: { user: User }) {
  const { setUser } = useAuth();
  const notify = useToast();
  const [name, setName] = useState(user.username ?? "");
  const [email, setEmail] = useState(user.email);
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const [saving, setSaving] = useState(false);

  const changes: { username?: string; email?: string } = {};
  if (name.trim() !== (user.username ?? "")) changes.username = name.trim();
  if (email.trim().toLowerCase() !== user.email) changes.email = email.trim();
  const dirty = Object.keys(changes).length > 0;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Enter the name other cooks will see.";
    else if (name.trim().length > 40) next.name = "Keep your name under 40 characters.";
    if (!EMAIL_RE.test(email.trim())) next.email = "Enter a valid email address, like name@example.com.";
    setErrors(next);
    if (Object.keys(next).length || !dirty) return;
    setSaving(true);
    try {
      const updated = await userApi.update(user.id, changes);
      setUser(updated);
      notify("Profile saved.");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setErrors({ email: "Another account already uses this email." });
      else notify((err as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={onSubmit} className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
      <Field label="Name" hint="Shown on your recipes and shared weeks." error={errors.name}>
        {(p) => <TextInput {...p} autoComplete="nickname" value={name} onChange={(e) => setName(e.target.value)} />}
      </Field>
      <Field label="Email" hint="Used to sign in." error={errors.email}>
        {(p) => <TextInput {...p} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
      </Field>
      <div className="flex justify-end gap-gutter-sm pt-gutter-xs sm:col-span-2">
        {dirty && (
          <Button
            variant="ghost"
            onClick={() => {
              setName(user.username ?? "");
              setEmail(user.email);
              setErrors({});
            }}
          >
            Reset
          </Button>
        )}
        <Button type="submit" disabled={!dirty || saving}>
          {saving ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </form>
  );
}

type PwKey = "current" | "next" | "confirm";

/** The API does not ask for the current password, so it is checked here by signing in with it first. */
export function ChangePasswordForm({ user }: { user: User }) {
  const notify = useToast();
  const [form, setForm] = useState<Record<PwKey, string>>({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState<Partial<Record<PwKey, string>>>({});
  const [saving, setSaving] = useState(false);
  const set = (key: PwKey) => (e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!form.current) next.current = "Enter your current password.";
    if (form.next.length < 8) next.next = "Use at least 8 characters.";
    else if (form.next === form.current) next.next = "Choose a password you haven't used here.";
    if (form.confirm !== form.next) next.confirm = "The passwords don't match.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      try {
        await loginWithPassword(user.email, form.current);
      } catch {
        setErrors({ current: "That isn't your current password." });
        return;
      }
      await userApi.update(user.id, { password: form.next });
      setForm({ current: "", next: "", confirm: "" });
      notify("Password updated.");
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={onSubmit} className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
      {/* Lets password managers match the account. */}
      <input type="email" autoComplete="username" value={user.email} readOnly hidden />
      <Field label="Current password" error={errors.current} className="sm:col-span-2">
        {(p) => <PasswordInput {...p} autoComplete="current-password" value={form.current} onChange={set("current")} />}
      </Field>
      <Field label="New password" error={errors.next}>
        {(p) => (
          <div className="flex flex-col gap-gutter-sm">
            <PasswordInput {...p} autoComplete="new-password" placeholder="At least 8 characters" value={form.next} onChange={set("next")} />
            <StrengthMeter password={form.next} />
          </div>
        )}
      </Field>
      <Field label="Confirm new password" error={errors.confirm}>
        {(p) => <PasswordInput {...p} autoComplete="new-password" placeholder="Repeat new password" value={form.confirm} onChange={set("confirm")} />}
      </Field>
      <div className="flex justify-end pt-gutter-xs sm:col-span-2">
        <Button type="submit" variant="secondary" disabled={saving}>
          {saving ? "Updating…" : "Update password"}
        </Button>
      </div>
    </form>
  );
}
