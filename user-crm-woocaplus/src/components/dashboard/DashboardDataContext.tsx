"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from "react";
import { woocaplusApi } from "@/lib/woocaplus-api";
import type { Stats, Customer } from "@/lib/woocaplus-api";

export interface DashboardOrder {
  id: string;
  total: number;
  status?: string;
  paymentMethod?: string | null;
  dateCreated?: string;
}

interface DashboardData {
  loading: boolean;
  syncing: boolean;
  connected: boolean;
  connectionState:
  | "plugin_not_installed"
  | "plugin_inactive"
  | "waiting_for_completion"
  | "connecting"
  | "connected"
  | "authentication_failed"
  | "disconnected"
  | "connection_error"
  | "checking";
  siteUrl: string | null;
  stats: Stats | null;
  customers: Customer[];
  orders: DashboardOrder[];
  listsLoading: boolean;
  listsLoaded: boolean;
  listsError: string | null;
  ensureLists: () => Promise<void>;
  refreshDashboard: () => Promise<void>;
}

const noopEnsure = async () => { };
const noopRefresh = async () => { };

const emptyData: DashboardData = {
  loading: true,
  syncing: false,
  connected: false,
  connectionState: "checking",
  siteUrl: null,
  stats: null,
  customers: [],
  orders: [],
  listsLoading: false,
  listsLoaded: false,
  listsError: null,
  ensureLists: noopEnsure,
  refreshDashboard: noopRefresh,
};

const DashboardDataContext = createContext<DashboardData>(emptyData);

export function useDashboardData() {
  return useContext(DashboardDataContext);
}

/** Call from widgets that need customers/orders — fetches once when first used (e.g. after LazySection mounts). */
export function useDashboardLists() {
  const data = useDashboardData();
  useEffect(() => {
    if (data.connected) {
      void data.ensureLists();
    }
  }, [data.connected, data.ensureLists]);
  return data;
}

function mapOrders(raw: any[] | undefined): DashboardOrder[] {
  return (raw || []).map((o: any) => ({
    id: String(o.id),
    total: Number(o.total || 0),
    status: o.status,
    paymentMethod: o.paymentMethod ?? o.payment_method ?? null,
    dateCreated: o.dateCreated ?? o.date_created ?? undefined,
  }));
}

export function DashboardDataProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [connected, setConnected] = useState(false);
  const [connectionState, setConnectionState] =
    useState<DashboardData["connectionState"]>("checking");
  const [siteUrl, setSiteUrl] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<DashboardOrder[]>([]);
  const [listsLoading, setListsLoading] = useState(false);
  const [listsLoaded, setListsLoaded] = useState(false);
  const [listsError, setListsError] = useState<string | null>(null);
  const listsPromise = useRef<Promise<void> | null>(null);
  const listsLoadedRef = useRef(false);

  useEffect(() => {
    listsLoadedRef.current = listsLoaded;
  }, [listsLoaded]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const conn = await woocaplusApi.checkSiteConnection();

      if (conn.state !== "connected") {
        if (!cancelled) {
          setLoading(false);
          setConnected(false);
          setConnectionState(conn.state);
          setSiteUrl(conn.siteUrl);
        }
        return;
      }

      const statsRes = await woocaplusApi.getStats().catch(() => null);
      if (cancelled) return;

      setLoading(false);
      setConnected(true);
      setConnectionState(conn.state);
      setSiteUrl(conn.siteUrl);
      setStats((statsRes as any)?.success ? (statsRes as any).data : null);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const ensureLists = useCallback(async () => {
    if (listsLoaded || !connected) return;
    if (listsPromise.current) return listsPromise.current;

    setListsLoading(true);
    listsPromise.current = (async () => {
      try {
        const fetchAll = async <T,>(
          fetchPage: (page: number, limit: number) => Promise<any>,
        ): Promise<T[]> => {
          const limit = 250;
          const first = await fetchPage(1, limit);
          if (!first?.success) throw new Error(first?.message || "دریافت داده ناموفق بود");
          const pages = Math.max(1, Number(first.meta?.totalPages || 1));
          const results = [first];
          for (let page = 2; page <= pages; page += 1) {
            results.push(await fetchPage(page, limit));
          }
          return results.flatMap((response) => response?.data || []) as T[];
        };
        const [allCustomers, allOrders] = await Promise.all([
          fetchAll<Customer>(woocaplusApi.getCustomers),
          fetchAll<any>(woocaplusApi.getOrders),
        ]);
        setCustomers(allCustomers);
        setOrders(mapOrders(allOrders));
        setListsLoaded(true);
        setListsError(null);
      } catch (error: any) {
        // Keep the last known-good data visible. A temporary refresh failure
        // must not turn dashboard widgets into fake zero/empty states.
        setListsLoaded(false);
        setListsError(error?.message || "دریافت داده‌های نمودار ناموفق بود");
      } finally {
        setListsLoading(false);
        listsPromise.current = null;
      }
    })();

    return listsPromise.current;
  }, [connected, listsLoaded]);

  const refreshDashboard = useCallback(async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      // The manual sync endpoint is authoritative. Do not block it behind a
      // transient connection-status probe and never erase the last good stats
      // while a refresh is in progress.
      const syncResult = await woocaplusApi.syncNow();
      if (!syncResult.success) {
        throw new Error(syncResult.message || "همگام‌سازی انجام نشد");
      }

      setConnected(true);
      setConnectionState("connected");
      if (syncResult.siteUrl) {
        setSiteUrl(syncResult.siteUrl);
      }

      // Replace the KPI snapshot only after a successful DB read.
      const statsRes = await woocaplusApi.getStats();
      if (!statsRes?.success || !statsRes.data) {
        throw new Error(statsRes?.message || "دریافت آمار بروزشده ناموفق بود");
      }
      setStats(statsRes.data);

      // Mark list-backed widgets stale without clearing what the user is
      // currently seeing. useDashboardLists() will reload all pages and swap
      // in the fresh arrays when the fetch completes.
      if (listsLoadedRef.current) {
        setListsLoaded(false);
        listsPromise.current = null;
      }
    } finally {
      setSyncing(false);
    }
  }, [syncing]);

  const value = useMemo<DashboardData>(
    () => ({
      loading,
      syncing,
      connected,
      connectionState,
      siteUrl,
      stats,
      customers,
      orders,
      listsLoading,
      listsLoaded,
      listsError,
      ensureLists,
      refreshDashboard,
    }),
    [
      loading,
      syncing,
      connected,
      connectionState,
      siteUrl,
      stats,
      customers,
      orders,
      listsLoading,
      listsLoaded,
      listsError,
      ensureLists,
      refreshDashboard,
    ],
  );

  return (
    <DashboardDataContext.Provider value={value}>
      {children}
    </DashboardDataContext.Provider>
  );
}

export function ConnectionGate({ children }: { children: ReactNode }) {
  const { loading, connectionState } = useDashboardData();

  if (loading || connectionState !== "disconnected") return <>{children}</>;

  return (
    <div className="relative h-full">
      <div className="pointer-events-none h-full select-none opacity-40 grayscale">
        {children}
      </div>
    </div>
  );
}
