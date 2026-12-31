"use client";

import { GoogleAnalytics as NextGoogleAnalytics } from "@next/third-parties/google";
import { useEffect } from "react";
import type { CookieConsentChoice } from "@/lib/analytics/consent";
import {
  clearGaClientCookies,
  denyAnalyticsConsent,
  getGaMeasurementId,
  grantAnalyticsConsent,
  removeGaScripts,
} from "@/lib/analytics/gtag";

type Props = {
  consent: CookieConsentChoice | null;
};

/**
 * GA4 after consent — @next/third-parties loads gtag reliably in Next dev.
 * grantAnalyticsConsent() must run in render before <NextGoogleAnalytics /> mounts.
 */
export default function GoogleAnalytics({ consent }: Props) {
  const measurementId = getGaMeasurementId();
  const analyticsGranted = consent?.analytics === true;
  const analyticsRejected = consent?.analytics === false;

  useEffect(() => {
    if (!measurementId || !analyticsRejected) return;
    denyAnalyticsConsent();
    clearGaClientCookies();
    removeGaScripts();
  }, [analyticsRejected, measurementId]);

  // Google tag sends the initial view. Enhanced Measurement handles history changes.

  if (!measurementId || !analyticsGranted) return null;

  grantAnalyticsConsent();

  return <NextGoogleAnalytics gaId={measurementId} />;
}
