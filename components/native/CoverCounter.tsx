"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import mode from "../../lib/shipsite-measure-mode";
import { automated, privacySignal } from "../../lib/shipsite-events";

type EventName = "page_view" | "price_view" | "task_start" | "task_complete" | "task_error" | "export";
const pages = new Set(["/", "/about/", "/pricing/", "/contact/", "/privacy/", "/terms/", "/refund/"]);

// This site accepts anonymous counters only. No input, URL parameters, identifiers or vendor calls.
export function countCover(name: EventName) {
  try {
    if (mode !== "aggregate" || privacySignal()) return;
    const path = location.pathname;
    if (!pages.has(path)) return;
    const props: {probe?: number; site_version_id?: string} = {};
    if (automated()) props.probe = 1;
    const version = document.querySelector<HTMLMetaElement>('meta[name="shipsite-version"]')?.content;
    if (version && /^ver_[A-Za-z0-9_.-]{1,124}$/.test(version)) props.site_version_id = version;
    void fetch("/api/_site/events", {
      method: "POST", mode: "same-origin", credentials: "omit", referrerPolicy: "origin",
      redirect: "error", keepalive: true,
      // One event row key per dispatch, never reused across actions or kept on device.
      headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
      body: JSON.stringify({ name, path, props }),
    }).catch(() => {});
  } catch { /* Counters must never prevent a local export. */ }
}

export function CoverPageCounter() {
  const path = usePathname();
  const previous = useRef<string | null>(null);
  useEffect(() => {
    if (!path || previous.current === path) return;
    previous.current = path;
    countCover("page_view");
    if (path === "/pricing/") countCover("price_view");
  }, [path]);
  return null;
}
