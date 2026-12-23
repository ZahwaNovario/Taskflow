"use client";

import { useEffect } from "react";

/**
 * Registers the minimal service worker (public/sw.js) in production builds only.
 * It caches static assets and shows an offline page for navigations; task data is never cached.
 * In development it removes leftover registrations/caches from earlier production builds on the
 * same origin so that stale chunks never mask local changes.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => Promise.all(registrations.map((reg) => reg.unregister())))
        .then(() => caches.keys())
        .then((keys) => Promise.all(keys.filter((key) => key.startsWith("taskflow-")).map((key) => caches.delete(key))))
        .catch(() => undefined);
      return;
    }

    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Registration is best-effort: the app keeps working as a normal web page.
      });
    };

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}
