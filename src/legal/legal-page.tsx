import Link from "next/link";
import type { ReactNode } from "react";

import { bodyPath, GLOW, MARK, markPath, STOPS } from "@/hero/logo-shape";
import { UPDATED } from "@/site";

import { LegalNav } from "./legal-nav";

/** Page de texte : le logo ramène à l'accueil, puis des sections courtes. */
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="px-5 pt-5 wide:px-[5vw] wide:pt-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-full font-display text-2xl font-semibold tracking-tight outline-offset-4 outline-fg focus-visible:outline-2"
        >
          <SmallLogo />
          Armoni
        </Link>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pt-14 pb-20">
        <h1 className="font-display text-[clamp(2.25rem,8vw,3.75rem)] leading-none font-semibold tracking-[-0.04em]">
          {title}
        </h1>
        <p className="mt-4 text-sm text-muted">Mis à jour le {UPDATED}</p>
        <div className="mt-12 space-y-10">{children}</div>
      </main>
      <LegalNav className="justify-center" />
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-soft [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-4 [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-5 [&_strong]:font-semibold [&_strong]:text-fg [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_ul]:marker:text-accent">
        {children}
      </div>
    </section>
  );
}

/** Une information de `site.ts`, ou un repère bien visible tant qu'elle manque. */
export function Fact({ value, missing }: { value: string; missing: string }) {
  if (value) return value.includes("@") ? <a href={`mailto:${value}`}>{value}</a> : value;
  return (
    <mark className="rounded bg-[#edc766] px-1.5 text-on-accent">[à compléter : {missing}]</mark>
  );
}

function SmallLogo() {
  const r = 16;
  return (
    <svg aria-hidden viewBox="-18 -18 36 36" className="size-9">
      <defs>
        <radialGradient
          id="small-logo"
          gradientUnits="userSpaceOnUse"
          cx={GLOW.cx * r}
          cy={GLOW.cy * r}
          r={GLOW.r * r}
        >
          {STOPS.map(([offset, color]) => (
            <stop key={offset} offset={offset} stopColor={color} />
          ))}
        </radialGradient>
      </defs>
      <path d={bodyPath(0, 1, r)} fill="url(#small-logo)" />
      <path d={markPath(0, r * 1.35)} fill={MARK} transform="translate(5 2)" />
    </svg>
  );
}
