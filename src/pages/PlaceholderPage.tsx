// Temporary page shown until each screen is built on its own branch.
export default function PlaceholderPage({ title }: { title: string }) {
  return (
    <section className="mx-auto max-w-7xl animate-enter px-gutter-md py-section sm:px-gutter-lg lg:px-gutter-xl">
      <h1 className="font-display text-display-lg-mobile md:text-headline-lg">{title}</h1>
      <p className="mt-gutter-sm text-body-lg text-on-surface-variant">This page is coming soon.</p>
    </section>
  );
}
