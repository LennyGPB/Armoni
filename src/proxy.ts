import { NextResponse, type NextRequest } from "next/server";
import NextAuth from "next-auth";

import { LOCALE_COOKIE, negotiateLocale } from "@/i18n/config";
import { authConfig } from "@/lib/auth.config";
import { PREFERENCE_COOKIE_MAX_AGE } from "@/lib/preferences";

const { auth } = NextAuth(authConfig);

/** Pages accessibles sans être connecté. */
const PUBLIC_PATHS = ["/login", "/verify"];
/** Pages réservées aux visiteurs non connectés. */
const GUEST_ONLY_PATHS = ["/login", "/verify"];
const ONBOARDING_PATH = "/onboarding";

const isDev = process.env.NODE_ENV === "development";

function matches(pathname: string, paths: string[]) {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

function redirectTo(req: NextRequest, pathname: string, callbackUrl?: string) {
  const url = new URL(pathname, req.nextUrl);
  if (callbackUrl) url.searchParams.set("callbackUrl", callbackUrl);
  return NextResponse.redirect(url);
}

export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const user = req.auth?.user;
  // /dev/* (catalogue UI) : ouvert en développement uniquement.
  const isPublic = matches(pathname, PUBLIC_PATHS) || (isDev && matches(pathname, ["/dev"]));

  let response: NextResponse;

  if (!user) {
    response = isPublic
      ? NextResponse.next()
      : redirectTo(req, "/login", pathname === "/" ? undefined : `${pathname}${search}`);
  } else if (matches(pathname, GUEST_ONLY_PATHS)) {
    response = redirectTo(req, user.onboarded ? "/" : ONBOARDING_PATH);
  } else if (!user.onboarded && pathname !== ONBOARDING_PATH && !matches(pathname, ["/dev"])) {
    response = redirectTo(req, ONBOARDING_PATH);
  } else if (user.onboarded && pathname === ONBOARDING_PATH) {
    response = redirectTo(req, "/");
  } else {
    response = NextResponse.next();
  }

  // Premier lancement : on détecte la langue et on la mémorise.
  if (!req.cookies.has(LOCALE_COOKIE)) {
    response.cookies.set(LOCALE_COOKIE, negotiateLocale(req.headers.get("accept-language")), {
      path: "/",
      maxAge: PREFERENCE_COOKIE_MAX_AGE,
      sameSite: "lax",
    });
  }

  return response;
});

export const config = {
  // Tout sauf : routes API (dont /api/auth), fichiers Next et assets (tout chemin avec une extension).
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
