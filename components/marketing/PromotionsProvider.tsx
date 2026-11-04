"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { scheduledNow, type PromoSchedule, type PublicPromotions } from "@/lib/promotionsShared";

interface PromotionsContextValue {
  /** Null until the browser has read them (and if they can't be read: the site just shows no promotions). */
  promotions: PublicPromotions | null;
  /** Today, as the visitor's browser sees it. Null on the server and on the first paint. */
  now: Date | null;
}

const PromotionsContext = createContext<PromotionsContextValue>({ promotions: null, now: null });

const CLOCK_REFRESH_MS = 60_000;

/** Reads the promotions once per visit and keeps a clock, so day and date rules stay right on pages cached for a while. */
export function PromotionsProvider({ children }: { children: React.ReactNode }) {
  const [promotions, setPromotions] = useState<PublicPromotions | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), CLOCK_REFRESH_MS);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/promotions")
      .then((response) => (response.ok ? response.json() : null))
      .then((data: PublicPromotions | null) => {
        if (!cancelled && data) setPromotions(data);
      })
      .catch(() => {
        // Promotions are a nicety: without them the site works as usual.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(() => ({ promotions, now }), [promotions, now]);
  return <PromotionsContext.Provider value={value}>{children}</PromotionsContext.Provider>;
}

export function usePromotions(): PromotionsContextValue {
  return useContext(PromotionsContext);
}

/** The items whose switch, weekdays and dates allow showing them today. */
export function useScheduled<T extends PromoSchedule>(items: T[]): T[] {
  const { now } = usePromotions();
  return useMemo(() => scheduledNow(items, now), [items, now]);
}
