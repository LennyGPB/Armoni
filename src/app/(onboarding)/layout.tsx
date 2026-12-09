import { PageBackdrop } from "@/components/ui/page-backdrop";

/** Onboarding : plein écran, une étape à la fois, sans navigation. */
export default function OnboardingLayout({ children }: LayoutProps<"/">) {
  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5">
      <PageBackdrop />
      {children}
    </main>
  );
}
