import "./globals.css";

import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";

import { SITE_URL } from "@/site";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap" });

const title = "Armoni · Ton second cerveau";
const description =
  "Dis-lui tout, il range : budget, repas, sport, lecture, voyages, habitudes. Une seule app.";

export const metadata: Metadata = {
  metadataBase: SITE_URL ? new URL(SITE_URL) : undefined,
  title: { default: title, template: "%s · Armoni" },
  description,
  applicationName: "Armoni",
  openGraph: { title, description, siteName: "Armoni", locale: "fr_FR", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  colorScheme: "dark",
  themeColor: "#000000",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${inter.variable} ${outfit.variable}`}>
      <body className="bg-bg font-sans text-fg antialiased">{children}</body>
    </html>
  );
}
