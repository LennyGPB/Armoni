import Link from "next/link";

import { LEGAL_LINKS } from "@/site";

export function LegalNav({ className = "" }: { className?: string }) {
  return (
    <footer className="px-3 pt-2 pb-[max(0.375rem,env(safe-area-inset-bottom))] sm:px-5 sm:pb-[max(1rem,env(safe-area-inset-bottom))] wide:px-[5vw]">
      <nav aria-label="Informations légales">
        <ul
          className={`flex gap-x-3 text-[clamp(10px,2.9vw,11.5px)] whitespace-nowrap text-muted sm:gap-x-5 sm:text-[13px] ${className}`}
        >
          {LEGAL_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="block rounded py-2.5 outline-fg transition-colors hover:text-fg focus-visible:outline-2 sm:py-1.5"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
