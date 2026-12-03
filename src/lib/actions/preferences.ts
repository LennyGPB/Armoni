"use server";

import { cookies } from "next/headers";

import { isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isTheme, PREFERENCE_COOKIE_MAX_AGE, THEME_COOKIE } from "@/lib/preferences";

const cookieOptions = { path: "/", maxAge: PREFERENCE_COOKIE_MAX_AGE, sameSite: "lax" } as const;

/** Le cookie sert au rendu (pas de flash), la base garde la préférence d'un appareil à l'autre. */
export async function updateTheme(theme: unknown) {
  if (!isTheme(theme)) return;
  (await cookies()).set(THEME_COOKIE, theme, cookieOptions);

  const session = await auth();
  if (session?.user?.id) {
    await prisma.user.update({ where: { id: session.user.id }, data: { theme } });
  }
}

/** Changer le cookie suffit pour que Next renvoie l'UI dans la nouvelle langue. */
export async function updateLocale(locale: unknown) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, cookieOptions);

  const session = await auth();
  if (session?.user?.id) {
    await prisma.user.update({ where: { id: session.user.id }, data: { locale } });
  }
}
