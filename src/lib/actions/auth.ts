"use server";

import { redirect } from "next/navigation";
import { AuthError } from "next-auth";

import { signIn, signOut } from "@/lib/auth";
import { safeRedirectPath } from "@/lib/utils";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function loginError(type: string): never {
  redirect(`/login?error=${encodeURIComponent(type)}`);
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
