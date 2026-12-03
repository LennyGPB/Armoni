import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

/**
 * Config « légère », sans Prisma : utilisée telle quelle par le proxy.
 * La config complète (adapter, lien magique, accès DB) est dans ./auth.ts.
 */
export const authConfig = {
  // JWT : le proxy lit la session sans requête en base à chaque navigation.
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    verifyRequest: "/verify",
    error: "/login",
  },
  providers: [
    // Google vérifie les emails : on peut lier sans risque un compte créé par lien magique
    // (sinon l'utilisateur tombe sur « OAuthAccountNotLinked »).
    Google({ allowDangerousEmailAccountLinking: true }),
  ],
  callbacks: {
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      session.user.onboarded = token.onboarded === true;
      return session;
    },
  },
} satisfies NextAuthConfig;
