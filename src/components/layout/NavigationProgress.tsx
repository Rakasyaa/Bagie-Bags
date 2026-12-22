"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

const NAV_START_EVENT = "bagiee:nav-start";

/** Panggil sebelum `router.push(...)` agar progress bar atas langsung aktif. */
export function notifyNavigationStart() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(NAV_START_EVENT));
  }
}

/**
 * Progress bar tipis di bagian paling atas layar yang aktif seketika saat
 * pengguna menekan tautan internal, memberi umpan balik instan ketika
 * jaringan atau server sedang lambat.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  const trickleRef = useRef<number | null>(null);
  const finishRef = useRef<number | null>(null);
  const safetyRef = useRef<number | null>(null);
  const activeRef = useRef(false);
  const prevRouteRef = useRef(routeKey);

  const clearTimers = useCallback(() => {
    if (trickleRef.current !== null) {
      window.clearInterval(trickleRef.current);
      trickleRef.current = null;
    }
    if (finishRef.current !== null) {
      window.clearTimeout(finishRef.current);
      finishRef.current = null;
    }
    if (safetyRef.current !== null) {
      window.clearTimeout(safetyRef.current);
      safetyRef.current = null;
    }
  }, []);

  const finish = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    clearTimers();
    setProgress(100);
    finishRef.current = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 220);
  }, [clearTimers]);

  const start = useCallback(() => {
    clearTimers();
    activeRef.current = true;
    setVisible(true);
    setProgress(18);

    trickleRef.current = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 88) return prev;
        const step = prev < 50 ? 11 : prev < 75 ? 5 : 2;
        return Math.min(88, prev + step);
      });
    }, 220);

    // Pengaman bila navigasi dibatalkan atau gagal
    safetyRef.current = window.setTimeout(() => {
      finish();
    }, 15_000);
  }, [clearTimers, finish]);

  // Selesaikan progress bar setiap kali rute berubah
  useEffect(() => {
    if (prevRouteRef.current !== routeKey) {
      prevRouteRef.current = routeKey;
      const timer = window.setTimeout(() => finish(), 0);
      return () => window.clearTimeout(timer);
    }
  }, [routeKey, finish]);

  useEffect(() => {
    function handleDocumentClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor || !anchor.href) return;
      if (anchor.hasAttribute("download")) return;
      if (anchor.target && anchor.target !== "_self") return;

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (nextUrl.origin !== window.location.origin) return;
      if (
        nextUrl.pathname === window.location.pathname &&
        nextUrl.search === window.location.search
      ) {
        return;
      }

      start();
    }

    function handleCustomStart() {
      start();
    }

    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener(NAV_START_EVENT, handleCustomStart);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener(NAV_START_EVENT, handleCustomStart);
      clearTimers();
    };
  }, [start, clearTimers]);

  if (!visible && progress === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] overflow-hidden bg-blush-soft/40 transition-opacity duration-200"
      style={{ opacity: visible ? 1 : 0 }}
    >
      <div
        className="h-full bg-gradient-to-r from-brand via-rose to-brand shadow-[0_0_10px_rgba(203,10,18,0.45)] transition-[width] duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
