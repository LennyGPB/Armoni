import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { GoogleIcon, MailIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  signInWithEmail,
  signInWithGoogle,
  signInWithPassword,
  signUpWithPassword,
} from "@/lib/actions/auth";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/password";
import { safeRedirectPath } from "@/lib/utils";

const KNOWN_ERRORS = [
  "InvalidEmail",
  "CredentialsSignin",
  "EmailTaken",
  "WeakPassword",
  "OAuthAccountNotLinked",
  "Verification",
  "AccessDenied",
  "Configuration",
] as const;
type KnownError = (typeof KNOWN_ERRORS)[number];

function toErrorKey(value: unknown): KnownError | "default" | null {
  if (typeof value !== "string" || !value) return null;
  return (KNOWN_ERRORS as readonly string[]).includes(value) ? (value as KnownError) : "default";
}

// La page dépend de l'URL (?error, ?callbackUrl) : rendu bloquant assumé, elle est légère.
export const instant = false;

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const [{ error, callbackUrl, mode }, t] = await Promise.all([
    searchParams,
    getTranslations("auth.login"),
  ]);
  const errorKey = toErrorKey(error);
  const redirectTo = safeRedirectPath(callbackUrl);
  const signup = mode === "signup";
  // Bascule connexion ↔ inscription, en gardant la page de retour.
  const switchHref = (next: "signup" | null) => {
    const params = new URLSearchParams();
    if (next) params.set("mode", next);
    if (redirectTo !== "/") params.set("callbackUrl", redirectTo);
    const query = params.toString();
    return query ? `/login?${query}` : "/login";
  };

  return (
    <Card size="lg" className="flex w-full flex-col gap-8">
      <div className="flex flex-col items-center gap-5 text-center">
        <FluidEntity size="lg" />
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {t(signup ? "signupTitle" : "title")}
          </h1>
          <p className="text-soft">{t(signup ? "signupSubtitle" : "subtitle")}</p>
        </div>
      </div>

      {errorKey ? (
        <p role="alert" className="rounded-bubble-sm bg-danger/10 px-4 py-3 text-sm text-danger">
          {t(`errors.${errorKey}`)}
        </p>
      ) : null}

      <form action={signInWithGoogle}>
        <input type="hidden" name="callbackUrl" value={redirectTo} />
        <SubmitButton variant="secondary" size="lg" className="w-full">
          <GoogleIcon />
          {t("google")}
        </SubmitButton>
      </form>

      <div className="flex items-center gap-4 text-xs tracking-widest text-muted uppercase">
        <span aria-hidden className="h-px flex-1 bg-border" />
        {t("or")}
        <span aria-hidden className="h-px flex-1 bg-border" />
      </div>

      <form
        action={signup ? signUpWithPassword : signInWithPassword}
        className="flex flex-col gap-4"
      >
        <input type="hidden" name="callbackUrl" value={redirectTo} />
        <Input
          id="email"
          name="email"
          type="email"
          required
          autoComplete={signup ? "username" : "email"}
          inputMode="email"
          label={t("emailLabel")}
          placeholder={t("emailPlaceholder")}
        />
        <Input
          id="password"
          name="password"
          type="password"
          required
          minLength={signup ? PASSWORD_MIN : undefined}
          maxLength={PASSWORD_MAX}
          autoComplete={signup ? "new-password" : "current-password"}
          label={t("passwordLabel")}
          hint={signup ? t("passwordHint", { min: PASSWORD_MIN }) : undefined}
        />
        <SubmitButton size="lg" className="w-full">
          {t(signup ? "signupSubmit" : "passwordSubmit")}
        </SubmitButton>
        {signup ? null : (
          // Même champ email, sans mot de passe : on envoie un lien magique.
          <button
            type="submit"
            formAction={signInWithEmail}
            formNoValidate
            className="mx-auto flex items-center gap-2 rounded-full px-3 py-1.5 text-sm text-soft outline-none hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
          >
            <MailIcon className="size-4" />
            {t("emailSubmit")}
          </button>
        )}
      </form>

      <p className="text-center text-sm text-muted">
        {t(signup ? "hasAccount" : "noAccount")}{" "}
        <Link
          href={switchHref(signup ? null : "signup")}
          className="font-medium text-accent outline-none hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-accent"
        >
          {t(signup ? "toSignin" : "toSignup")}
        </Link>
      </p>
    </Card>
  );
}
