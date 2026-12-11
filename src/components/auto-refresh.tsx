"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Keeps an in-progress order page in sync while a staff member moves the
 * basket through the queue. Refreshes only while the tab is visible.
 */
export function AutoRefresh({ intervalMs = 25000 }: { intervalMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [router, intervalMs]);

  return null;
}
