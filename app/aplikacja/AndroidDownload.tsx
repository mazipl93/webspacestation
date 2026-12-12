"use client";
import { useEffect, useState } from "react";

export default function AndroidDownload({ href }: { href: string }) {
  const [available, setAvailable] = useState<boolean | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(href, { method: "HEAD", signal: controller.signal, cache: "no-store" })
      .then(r => setAvailable(r.ok && r.headers.get("content-type")?.includes("application/vnd.android.package-archive") === true))
      .catch(() => { if (!controller.signal.aborted) setAvailable(false); });
    return () => controller.abort();
  }, [href]);
  return available ? <a className="button" href={href}>Pobierz APK na Androida ↓</a> :
    <button className="button" disabled type="button" aria-live="polite">{available === null ? "Sprawdzanie dostępności…" : "Instalator chwilowo niedostępny"}</button>;
}
