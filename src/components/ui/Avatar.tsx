// The API stores no profile photos, so avatars show the user's initial.
const sizes = { sm: "h-8 w-8 text-label-md", md: "h-11 w-11 text-label-lg", lg: "h-20 w-20 text-headline-md", xl: "h-28 w-28 text-headline-lg" };

export default function Avatar({ name, size = "md" }: { name?: string | null; size?: keyof typeof sizes }) {
  const initial = (name?.trim() || "?").charAt(0).toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container font-title text-on-surface ${sizes[size]}`}
    >
      {initial}
    </span>
  );
}
