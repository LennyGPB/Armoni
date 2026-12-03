import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { buttonVariants } from "@/components/ui/button";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { UserIcon } from "@/components/ui/icons";

import { CaptureTrigger } from "./capture-trigger";
import { HeaderTitle } from "./header-title";
import { TopNav } from "./top-nav";

export async function AppHeader() {
  const t = await getTranslations();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/85 backdrop-blur-md">
      <a
        href="#main"
        className="sr-only rounded-bubble-sm bg-accent px-4 py-2 text-on-accent focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        {t("app.skipToContent")}
      </a>
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-5 md:px-8">
        <Link
          href="/"
          aria-label={t("nav.home")}
          className="flex items-center gap-2.5 rounded-bubble-sm font-display text-lg font-semibold tracking-[0.18em] outline-none focus-visible:outline-2 focus-visible:outline-accent"
        >
          <FluidEntity size="sm" className="size-7" />
          <span aria-hidden className="uppercase">
            <HeaderTitle />
          </span>
        </Link>

        <TopNav className="hidden md:block" />

        <div className="flex items-center gap-2">
          <CaptureTrigger className="hidden md:inline-flex" />
          <Link
            href="/profile"
            aria-label={t("nav.profile")}
            className={buttonVariants({ variant: "ghost", size: "icon" })}
          >
            <UserIcon />
          </Link>
        </div>
      </div>
    </header>
  );
}
