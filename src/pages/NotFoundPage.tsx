import { ButtonLink } from "../components/ui/Button";

export default function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-xl animate-enter flex-col items-center gap-gutter-md px-gutter-md py-section text-center">
      <h1 className="font-display text-display-lg-mobile md:text-display-lg">Page not found</h1>
      <p className="text-body-lg text-on-surface-variant">This page is not on the menu.</p>
      <ButtonLink to="/">Back to home</ButtonLink>
    </section>
  );
}
