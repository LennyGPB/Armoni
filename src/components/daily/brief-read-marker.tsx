"use client";

import { useEffect, useRef } from "react";

import { XP_EVENT } from "@/components/progress/xp-feedback";
import { markBriefReadAction } from "@/lib/actions/brief";

/** Marque le brief comme lu une fois qu'il est réellement affiché (pas pendant un pré-rendu). */
export function BriefReadMarker({ briefId }: { briefId: string }) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    // Brief lu = de l'XP : la goutte tombe dès que c'est enregistré.
    void markBriefReadAction(briefId).then(() => window.dispatchEvent(new Event(XP_EVENT)));
  }, [briefId]);
  return null;
}
