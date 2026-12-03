import Link from "next/link";

import { ArrowLeftIcon } from "@/components/ui/icons";

/** Bouton retour en goutte verte (même style que le reste de l'app). */
export function BackBlob({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="group relative grid size-11 shrink-0 place-items-center rounded-full text-on-accent transition-[scale] duration-200 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-90 motion-reduce:transition-none"
    >
      <span
        aria-hidden
        className="absolute inset-0 animate-blob rounded-blob bg-accent inset-shadow-button transition-transform duration-300 group-hover:scale-110 motion-reduce:animate-none motion-reduce:transition-none"
      />
      <ArrowLeftIcon className="relative size-5" />
    </Link>
  );
}
