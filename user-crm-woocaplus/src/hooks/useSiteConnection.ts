"use client";

import { useCallback, useEffect, useState } from "react";
import { woocaplusApi } from "@/lib/woocaplus-api";

export type SiteConnectionResult = {
  checking: boolean;
  connected: boolean;
  registered: boolean;
  siteUrl: string | null;
  message: string;
  state:
    | "plugin_not_installed"
    | "plugin_inactive"
    | "waiting_for_completion"
    | "connecting"
    | "connected"
    | "authentication_failed"
    | "disconnected"
    | "connection_error"
    | "checking";
  recheck: () => Promise<boolean>;
};

/**
 * Shared site-connection check for marketing / campaign screens.
 * `registered` = دامنه ثبت شده؛ `connected` = اتصال تأییدشده برقرار است.
 */
export function useSiteConnection(options?: {
  /** If true, block when site is only registered but not online-connected */
  requireOnline?: boolean;
}): SiteConnectionResult {
  const requireOnline = options?.requireOnline ?? false;
  const [checking, setChecking] = useState(true);
  const [connected, setConnected] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [siteUrl, setSiteUrl] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [state, setState] =
    useState<SiteConnectionResult["state"]>("checking");

  const recheck = useCallback(async () => {
    setChecking(true);
    try {
      const result = await woocaplusApi.checkSiteConnection({ force: true });
      const hasUrl = !!result?.siteUrl;
      const isOnline = result.state === "connected";

      setRegistered(hasUrl);
      setConnected(isOnline);
      setSiteUrl(result.siteUrl || null);
      setMessage(result.message || "");
      setState(result.state);

      if (requireOnline) {
        return result.state === "connected";
      }
      return hasUrl;
    } catch {
      setRegistered(false);
      setConnected(false);
      setSiteUrl(null);
      setMessage("بررسی اتصال سایت ناموفق بود.");
      setState("disconnected");
      return false;
    } finally {
      setChecking(false);
    }
  }, [requireOnline]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setChecking(true);
      try {
        const result = await woocaplusApi.checkSiteConnection();
        if (cancelled) return;
        const hasUrl = !!result?.siteUrl;
        const isOnline = result.state === "connected";
        setRegistered(hasUrl);
        setConnected(isOnline);
        setSiteUrl(result.siteUrl || null);
        setMessage(result.message || "");
        setState(result.state);
      } catch {
        if (!cancelled) {
          setRegistered(false);
          setConnected(false);
          setSiteUrl(null);
          setMessage("بررسی اتصال سایت ناموفق بود.");
          setState("disconnected");
        }
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return {
    checking,
    connected,
    registered,
    siteUrl,
    message,
    state,
    recheck,
  };
}
