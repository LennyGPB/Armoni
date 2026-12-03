import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { GoogleIcon, MailIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { signInWithEmail, signInWithGoogle } from "@/lib/actions/auth";
import { safeRedirectPath } from "@/lib/utils";

const KNOWN_ERRORS = [
  "InvalidEmail",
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
  const [{ error, callbackUrl }, t] = await Promise.all([
    searchParams,
    getTranslations("auth.login"),
  ]);
  const errorKey = toErrorKey(error);
  const redirectTo = safeRedirectPath(callbackUrl);

  return (
    <Card size="lg" className="flex w-full flex-col gap-8">
      <div className="flex flex-col items-center gap-5 text-center">
        <FluidEntity size="lg" />
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-3xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-soft">{t("subtitle")}</p>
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

      <form action={signInWithEmail} className="flex flex-col gap-4">
        <input type="hidden" name="callbackUrl" value={redirectTo} />
        <Input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          label={t("emailLabel")}
          placeholder={t("emailPlaceholder")}
          hint={t("emailHint")}
        />
        <SubmitButton size="lg" className="w-full">
          <MailIcon />
          {t("emailSubmit")}
        </SubmitButton>
      </form>
    </Card>
  );
}
