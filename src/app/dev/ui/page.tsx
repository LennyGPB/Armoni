import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { BottomNav } from "@/components/ui/bottom-nav";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { MailIcon, SettingsIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { LiquidProgress } from "@/components/ui/liquid-progress";
import { locales } from "@/i18n/config";
import { cn } from "@/lib/utils";

/** Catalogue du design system — n'existe pas en production. */
export default async function DevUiPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const t = await getTranslations("dev");

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-10 md:px-8">
        <h1 className="font-display text-4xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-soft">{t("description")}</p>
      </header>
      <div className="grid lg:grid-cols-2">
        <section className="light bg-bg text-fg" aria-label={t("light")}>
          <Showcase scope="light" />
        </section>
        <section className="dark bg-bg text-fg" aria-label={t("dark")}>
          <Showcase scope="dark" />
        </section>
      </div>
    </div>
  );
}

const SWATCHES = [
  { name: "bg", className: "bg-bg" },
  { name: "surface", className: "bg-surface" },
  { name: "border", className: "bg-border" },
  { name: "fg", className: "bg-fg" },
  { name: "soft", className: "bg-soft" },
  { name: "muted", className: "bg-muted" },
  { name: "accent", className: "bg-accent" },
  { name: "danger", className: "bg-danger" },
  { name: "read", className: "bg-module-read" },
  { name: "food", className: "bg-module-food" },
  { name: "trip", className: "bg-module-trip" },
  { name: "sport", className: "bg-module-sport" },
  { name: "routine", className: "bg-module-routine" },
  { name: "budget", className: "bg-module-budget" },
] as const;

type Formatter = Awaited<ReturnType<typeof getFormatter>>;

const SAMPLE_DATE = new Date(Date.UTC(2026, 10, 25, 8, 30));

const FORMAT_SAMPLES = [
  ["date", (f: Formatter, date: Date) => f.dateTime(date, "short")],
  ["currency", (f: Formatter) => f.number(1234.5, "currency")],
  ["percent", (f: Formatter) => f.number(0.42, "percent")],
  ["compact", (f: Formatter) => f.number(12500, "compact")],
] as const;

const MODULE_TONES = ["read", "food", "trip", "sport", "routine", "budget"] as const;

async function Showcase({ scope }: { scope: "light" | "dark" }) {
  const t = await getTranslations("dev");
  const formatters = await Promise.all(
    locales.map(async (locale) => ({ locale, format: await getFormatter({ locale }) })),
  );

  return (
    <div className="flex flex-col gap-12 px-5 py-10 md:px-8">
      <Section title={t("sections.colors")}>
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-7">
          {SWATCHES.map((swatch) => (
            <div key={swatch.name} className="flex flex-col gap-1.5">
              <span
                className={cn("h-12 rounded-bubble-sm border border-border", swatch.className)}
              />
              <span className="font-mono text-xs text-muted">{swatch.name}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title={t("sections.typography")}>
        <p className="font-display text-4xl font-semibold tracking-tight">{t("samples.display")}</p>
        <p className="text-soft">{t("samples.body")}</p>
        <p className="text-sm text-muted">{t("samples.body")}</p>
      </Section>

      <Section title={t("sections.buttons")}>
        <div className="flex flex-wrap items-center gap-3">
          <Button>{t("samples.primary")}</Button>
          <Button variant="secondary">{t("samples.secondary")}</Button>
          <Button variant="ghost">{t("samples.ghost")}</Button>
          <Button size="sm">
            <MailIcon />
            {t("samples.primary")}
          </Button>
          <Button variant="secondary" size="icon" aria-label={t("samples.secondary")}>
            <SettingsIcon />
          </Button>
          <Button disabled>{t("samples.primary")}</Button>
        </div>
      </Section>

      <Section title={t("sections.cards")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="flex flex-col gap-2">
            <CardTitle>{t("samples.cardTitle")}</CardTitle>
            <CardDescription>{t("samples.cardBody")}</CardDescription>
          </Card>
          <Card variant="outline" size="sm" className="flex flex-col gap-2">
            <CardTitle>{t("samples.cardTitle")}</CardTitle>
            <CardDescription>{t("samples.cardBody")}</CardDescription>
          </Card>
        </div>
      </Section>

      <Section title={t("sections.chips")}>
        <div className="flex flex-wrap gap-2">
          <Chip>{t("samples.secondary")}</Chip>
          <Chip tone="accent">{t("samples.primary")}</Chip>
          {MODULE_TONES.map((tone) => (
            <Chip key={tone} tone={tone}>
              {t(`modules.${tone}`)}
            </Chip>
          ))}
        </div>
      </Section>

      <Section title={t("sections.inputs")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id={`${scope}-name`}
            label={t("samples.inputLabel")}
            placeholder={t("samples.inputPlaceholder")}
            hint={t("samples.inputHint")}
          />
          <Input
            id={`${scope}-email`}
            type="email"
            label={t("samples.inputErrorLabel")}
            defaultValue="alex@"
            error={t("samples.inputError")}
          />
        </div>
      </Section>

      <Section title={t("sections.progress")}>
        <div className="flex flex-col gap-4">
          <LiquidProgress value={18} size="sm" label={t("samples.progressLabel")} />
          <LiquidProgress value={52} tone="routine" label={t("samples.progressLabel")} />
          <LiquidProgress value={86} size="lg" tone="budget" label={t("samples.progressLabel")} />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {[
            { value: 0.24, tone: "trip" as const, size: "sm" as const },
            { value: 0.42, tone: "accent" as const, size: "md" as const },
            { value: 0.71, tone: "food" as const, size: "lg" as const },
          ].map((gauge) => (
            <LiquidProgress
              key={gauge.tone}
              shape="circle"
              value={gauge.value * 100}
              tone={gauge.tone}
              size={gauge.size}
              label={t("samples.progressLabel")}
              valueText={formatters[0].format.number(gauge.value, "percent")}
            />
          ))}
        </div>
      </Section>

      <Section title={t("sections.entity")}>
        <div className="flex flex-wrap items-end gap-8">
          <FluidEntity size="sm" />
          <FluidEntity size="md" />
          <FluidEntity size="lg" />
          <div className="flex flex-col items-center gap-3">
            <FluidEntity size="lg" listening />
            <Chip tone="accent">{t("samples.listening")}</Chip>
          </div>
        </div>
      </Section>

      <Section title={t("sections.nav")}>
        <div className="overflow-hidden rounded-bubble border border-border pt-8">
          <BottomNav floating={false} />
        </div>
      </Section>

      <Section title={t("sections.formatting")}>
        <Card size="sm" className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <td />
                {formatters.map(({ locale }) => (
                  <th
                    key={locale}
                    scope="col"
                    className="pb-2 font-mono text-xs font-normal text-muted uppercase"
                  >
                    {locale}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FORMAT_SAMPLES.map(([key, render]) => (
                <tr key={key}>
                  <th scope="row" className="py-1 pr-6 font-normal text-soft">
                    {t(`samples.${key}`)}
                  </th>
                  {formatters.map(({ locale, format }) => (
                    <td key={locale} className="py-1 pr-6 tabular-nums">
                      {render(format, SAMPLE_DATE)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-medium tracking-widest text-muted uppercase">{title}</h2>
      {children}
    </section>
  );
}
