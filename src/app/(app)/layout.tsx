import { CaptureProvider } from "@/components/dump/capture-provider";
import { AppHeader } from "@/components/layout/app-header";
import { Suspense } from "react";

import { XpFeedbackSlot } from "@/components/progress/xp-feedback-slot";
import { BottomNav } from "@/components/ui/bottom-nav";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <CaptureProvider>
      <div className="flex min-h-dvh flex-col">
        <AppHeader />
        <main
          id="main"
          className="mx-auto w-full max-w-3xl flex-1 px-5 pt-8 pb-[calc(8rem+env(safe-area-inset-bottom))] md:px-8 md:pb-16"
        >
          {children}
        </main>
        <BottomNav />
        <Suspense fallback={null}>
          <XpFeedbackSlot />
        </Suspense>
      </div>
    </CaptureProvider>
  );
}
