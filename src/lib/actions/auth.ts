"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError, CredentialsSignin } from "next-auth";
import { z } from "zod";

import { defaultLocale, isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { hashPassword, PASSWORD_MAX, PASSWORD_MIN } from "@/lib/password";
import { isTheme, THEME_COOKIE } from "@/lib/preferences";
import { prisma } from "@/lib/prisma";

import { signIn, signOut } from "@/lib/auth";
import { safeRedirectPath } from "@/lib/utils";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function loginError(type: string, mode?: "signup"): never {
  redirect(`/login?error=${encodeURIComponent(type)}${mode ? `&mode=${mode}` : ""}`);
}

const passwordFormSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().max(PASSWORD_MAX),
});

function readPasswordForm(formData: FormData, mode?: "signup") {
  const parsed = passwordFormSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) loginError("InvalidEmail", mode);
  return parsed.data;
}

/** Connexion email + mot de passe. */
export async function signInWithPassword(formData: FormData) {
  const redirectTo = safeRedirectPath(formData.get("callbackUrl"));
  const { email, password } = readPasswordForm(formData);
  try {
    await signIn("credentials", { email, password, redirectTo });
  } catch (error) {
    if (error instanceof CredentialsSignin) loginError("CredentialsSignin");
    if (error instanceof AuthError) loginError(error.type);
    throw error;
  }
}

/**
 * Inscription email + mot de passe : on crée le compte et on connecte directement
 * (pas d'email de confirmation pour l'instant).
 */
export async function signUpWithPassword(formData: FormData) {
  const redirectTo = safeRedirectPath(formData.get("callbackUrl"));
  const { email, password } = readPasswordForm(formData, "signup");
  if (password.length < PASSWORD_MIN) loginError("WeakPassword", "signup");

  const existing = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      emailVerified: true,
      passwordHash: true,
      _count: { select: { accounts: true } },
    },
  });
  // Compte déjà là (mot de passe, Google ou lien magique) : on ne pose pas de mot de passe dessus.
  if (existing && (existing.passwordHash || existing.emailVerified || existing._count.accounts > 0))
    loginError("EmailTaken", "signup");

  const passwordHash = await hashPassword(password);
  if (existing) {
    // Lien magique demandé mais jamais ouvert : le compte est vide, on le reprend.
    await prisma.user.update({ where: { id: existing.id }, data: { passwordHash } });
  } else {
    const store = await cookies();
    const locale = store.get(LOCALE_COOKIE)?.value;
    const theme = store.get(THEME_COOKIE)?.value;
    await prisma.user.create({
      data: {
        email,
        passwordHash,
        locale: isLocale(locale) ? locale : defaultLocale,
        theme: isTheme(theme) ? theme : "system",
      },
    });
  }

  try {
    await signIn("credentials", { email, password, redirectTo });
  } catch (error) {
    if (error instanceof AuthError) loginError(error.type, "signup");
    throw error;
  }
}

export async function signInWithGoogle(formData: FormData) {
  const redirectTo = safeRedirectPath(formData.get("callbackUrl"));
  try {
    await signIn("google", { redirectTo });
  } catch (error) {
    if (error instanceof AuthError) loginError(error.type);
    throw error; // laisse passer le NEXT_REDIRECT de signIn
  }
}

export async function signInWithEmail(formData: FormData) {
  const redirectTo = safeRedirectPath(formData.get("callbackUrl"));
  const raw = formData.get("email");
  const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (!EMAIL_PATTERN.test(email)) loginError("InvalidEmail");

  try {
    await signIn("resend", { email, redirectTo });
  } catch (error) {
    if (error instanceof AuthError) loginError(error.type);
    throw error;
  }
}

export async function signOutAction() {
  await signOut({ redirectTo: "/login" });
}
