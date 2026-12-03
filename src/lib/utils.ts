import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge doit connaître les tokens custom du thème (globals.css),
 * sinon `cn("rounded-bubble", "rounded-full")` garderait les deux classes.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ["bubble", "bubble-sm", "drop", "blob", "cell"],
      animate: [
        "wave",
        "wave-y",
        "morph",
        "ripple",
        "eq",
        "blob",
        "rise",
        "slide-next",
        "slide-back",
        "pop",
        "dot",
        "squish-in",
        "squish-out",
        "blob-fill",
        "chip-live",
        "chip-select",
        "draw",
        "float",
        "morph-lively",
        "roam-a",
        "roam-b",
        "roam-c",
        "roam-d",
        "cell",
        "droplet",
        "caret",
        "fade-in",
      ],
    },
    classGroups: {
      "inset-shadow": [{ "inset-shadow": ["relief", "glass", "button"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** N'accepte que les chemins internes (évite les open redirects). */
export function safeRedirectPath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
