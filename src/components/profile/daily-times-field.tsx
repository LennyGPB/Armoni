"use client";

import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";

import { CheckIcon } from "@/components/ui/icons";
import { InfoGroup, InfoRow } from "@/components/ui/info-group";
import { updateDailyTimes } from "@/lib/actions/profile";

/** Heures du brief et du check-in : enregistrées dès qu'une heure change. */
export function DailyTimesField(props: { briefTime: string; checkinTime: string }) {
  const t = useTranslations("daily.times");
  const uid = useId();
  const [times, setTimes] = useState(props);
  const [state, setState] = useState<"idle" | "saved" | "error">("idle");
  const [pending, start] = useTransition();

  function change(key: "briefTime" | "checkinTime", value: string) {
    const next = { ...times, [key]: value };
    setTimes(next);
    setState("idle");
    if (!value) return;
    start(async () => {
      const result = await updateDailyTimes(next);
      setState(result.ok ? "saved" : "error");
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <InfoGroup>
        {(["briefTime", "checkinTime"] as const).map((key) => (
          <InfoRow
            key={key}
            label={
              <label htmlFor={`${uid}-${key}`}>
                {t(key === "briefTime" ? "brief" : "checkin")}
              </label>
            }
          >
            <input
              id={`${uid}-${key}`}
              type="time"
              step={900}
              value={times[key]}
              onChange={(event) => change(key, event.target.value)}
              className="h-11 rounded-full border border-border bg-bg px-4 font-display text-lg font-semibold tabular-nums [color-scheme:inherit] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
          </InfoRow>
        ))}
      </InfoGroup>
      <p role="status" className="flex h-5 items-center gap-1.5 text-sm">
        {state === "saved" && !pending ? (
          <span className="flex items-center gap-1.5 text-accent">
            <CheckIcon className="size-4" />
            {t("saved")}
          </span>
        ) : state === "error" ? (
          <span className="text-danger">{t("error")}</span>
        ) : null}
      </p>
    </div>
  );
}
