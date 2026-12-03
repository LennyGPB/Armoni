import "./globals.css";

import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { Suspense } from "react";

import { PreferenceScript } from "@/components/layout/preference-script";
import { PreferenceSync } from "@/components/layout/preference-sync";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { defaultLocale } from "@/i18n/config";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap" });

export const metadata: Metadata = {
  title: { default: "FLUID", template: "%s · FLUID" },
  applicationName: "FLUID",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

/**
 * Layout racine 100 % statique (Cache Components) :
 * - thème et `lang` posés avant le paint par PreferenceScript (cookies) ;
 * - tout ce qui dépend de la requête (langue, session) est rendu sous <Suspense>.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={defaultLocale}
      className={`${inter.variable} ${outfit.variable}`}
      suppressHydrationWarning
    >
      <head>
        <PreferenceScript />
      </head>
      <body className="min-h-dvh bg-bg font-sans text-fg antialiased">
        <Suspense fallback={<Splash />}>
          <NextIntlClientProvider>
            <PreferenceSync />
            {children}
          </NextIntlClientProvider>
        </Suspense>
      </body>
    </html>
  );
}

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <FluidEntity size="md" />
    </div>
  );
}
