import Link from "next/link";

import { LEGAL_LINKS } from "@/site";

export function LegalNav({ className = "" }: { className?: string }) {
  return (
    <footer className="px-5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] wide:px-[5vw]">
      <nav aria-label="Informations légales">
        <ul className={`flex flex-wrap gap-x-5 text-[13px] text-muted ${className}`}>
          {LEGAL_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="block rounded py-1.5 outline-fg transition-colors hover:text-fg focus-visible:outline-2"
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
