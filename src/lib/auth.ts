import "server-only";

import { PrismaAdapter } from "@auth/prisma-adapter";
import { cookies } from "next/headers";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Resend from "next-auth/providers/resend";
import { z } from "zod";

import { defaultLocale, isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { authConfig } from "@/lib/auth.config";
import { dummyHash, PASSWORD_MAX, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { isTheme, PREFERENCE_COOKIE_MAX_AGE, THEME_COOKIE } from "@/lib/preferences";

const credentialsSchema = z.object({
  email: z
    .email()
    .max(254)
    .transform((email) => email.trim().toLowerCase()),
  password: z.string().min(1).max(PASSWORD_MAX),
});

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers: [
    ...authConfig.providers,
    Resend({
      // AUTH_RESEND_KEY est lue automatiquement par le provider.
      from: process.env.EMAIL_FROM,
    }),
    // Email + mot de passe (pas de confirmation d'email pour l'instant).
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;
        const user = await prisma.user.findUnique({ where: { email } });
        // Même coût de calcul que l'email existe ou non : on ne révèle pas les comptes.
        const ok = await verifyPassword(password, user?.passwordHash ?? (await dummyHash()));
        if (!user?.passwordHash || !ok) return null;
        // Jamais le hash dans le jeton : seulement ce que le callback `jwt` lit.
        const { id, email: userEmail, name, image, onboardedAt } = user;
        return { id, email: userEmail, name, image, onboardedAt };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account, email }) {
      // Lien magique ouvert (le titulaire de l'adresse est là) sur un compte jamais confirmé :
      // le mot de passe a pu être posé par quelqu'un d'autre. On l'efface avant la confirmation.
      if (account?.provider === "resend" && !email?.verificationRequest && user.email) {
        await prisma.user.updateMany({
          where: {
            email: user.email.toLowerCase(),
            emailVerified: null,
            passwordHash: { not: null },
          },
          data: { passwordHash: null },
        });
      }
      return true;
    },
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
    async signIn({ user, account, isNewUser }) {
      if (!user.id) return;
      // Google sur un compte dont l'email n'a jamais été confirmé : le mot de passe a pu être
      // posé par quelqu'un d'autre avec cette adresse. On l'efface (le vrai titulaire est là).
      if (account?.provider === "google") {
        await prisma.user.updateMany({
          where: { id: user.id, emailVerified: null, passwordHash: { not: null } },
          data: { passwordHash: null },
        });
      }
      if (isNewUser) return;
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
