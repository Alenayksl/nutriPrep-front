// Nutrition pills: calories as plain text, macros with a tiny colored dot (the only color in the UI chrome).

const dotColor = { protein: "bg-macro-protein", carbs: "bg-macro-carbs", fat: "bg-macro-fat" } as const;
const letter = { protein: "P", carbs: "C", fat: "F" } as const;

export function KcalPill({ value }: { value?: number | null }) {
  return (
    <span className="rounded-full bg-surface-container px-2.5 py-1 font-label text-label-md text-on-surface tabular-nums">
      {value != null ? Math.round(value) : "–"} kcal
    </span>
  );
}

export function MacroPill({ kind, grams }: { kind: keyof typeof dotColor; grams?: number | null }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2 py-1 font-label text-label-md text-on-surface-variant tabular-nums">
      <span className={`h-1.5 w-1.5 rounded-full ${dotColor[kind]}`} aria-hidden="true" />
      {grams != null ? Math.round(grams) : "–"}g <span className="sr-only">{kind}</span>
      <span aria-hidden="true">{letter[kind]}</span>
    </span>
  );
}
