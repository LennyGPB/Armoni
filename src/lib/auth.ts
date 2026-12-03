import "server-only";

import { PrismaAdapter } from "@auth/prisma-adapter";
import { cookies } from "next/headers";
import NextAuth from "next-auth";
import Resend from "next-auth/providers/resend";

import { defaultLocale, isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { authConfig } from "@/lib/auth.config";
import { prisma } from "@/lib/prisma";
import { isTheme, PREFERENCE_COOKIE_MAX_AGE, THEME_COOKIE } from "@/lib/preferences";

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers: [
    ...authConfig.providers,
    Resend({
      // AUTH_RESEND_KEY est lue automatiquement par le provider.
      from: process.env.EMAIL_FROM,
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger }) {
      // Connexion : `user` est la ligne User venant de la base (adapter).
      if (user) {
        token.onboarded = Boolean(user.onboardedAt);
      }
      // `unstable_update()` côté serveur → on relit la base (jamais le client).
      if (trigger === "update" && token.sub) {
        const fresh = await prisma.user.findUnique({
          where: { id: token.sub },
          select: { onboardedAt: true },
        });
        token.onboarded = Boolean(fresh?.onboardedAt);
      }
      return token;
    },
  },
  events: {
    // Premier lancement : on enregistre la langue détectée et le thème choisi avant connexion.
    async createUser({ user }) {
      if (!user.id) return;
      const store = await cookies();
      const locale = store.get(LOCALE_COOKIE)?.value;
      const theme = store.get(THEME_COOKIE)?.value;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          locale: isLocale(locale) ? locale : defaultLocale,
          theme: isTheme(theme) ? theme : "system",
        },
      });
    },
    // Connexion d'un utilisateur existant : ses préférences en base redeviennent la référence.
    async signIn({ user, isNewUser }) {
      if (isNewUser || !user.id) return;
      const prefs = await prisma.user.findUnique({
        where: { id: user.id },
        select: { locale: true, theme: true },
      });
      if (!prefs) return;
      const store = await cookies();
      const options = { path: "/", maxAge: PREFERENCE_COOKIE_MAX_AGE, sameSite: "lax" } as const;
      store.set(LOCALE_COOKIE, prefs.locale, options);
      store.set(THEME_COOKIE, prefs.theme, options);
    },
  },
});
