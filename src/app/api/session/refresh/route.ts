import { NextResponse, type NextRequest } from "next/server";

import { auth, unstable_update } from "@/lib/auth";

/**
 * Remet la session à jour depuis la base, puis renvoie à l'accueil.
 * Cas : onboarding terminé sur un autre appareil. Le jeton de cet appareil dit encore
 * « pas onboardé » → le proxy renvoie vers /onboarding, qui renvoie vers / … en boucle.
 * Une page ne peut pas réécrire le cookie de session ; une route, si.
 */
export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.redirect(new URL("/login", request.url));
  await unstable_update({});
  return NextResponse.redirect(new URL("/", request.url));
}
