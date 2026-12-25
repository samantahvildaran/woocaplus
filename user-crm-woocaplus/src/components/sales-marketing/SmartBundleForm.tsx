"use client";
import Button from "@/components/ui/Button";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Package, Save, Sparkles, Link2, Search, CheckSquare, Square, Pencil } from "lucide-react";
import CustomDropdown from "@/components/ui/CustomDropdown";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import ValidationError from "@/components/ui/ValidationError";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { woocaplusApi } from "@/lib/woocaplus-api";
import { clubApi } from "@/lib/club-api";
import { THEME_COLORS } from "@/constants/themeColors";

type ProductOption = {
  id: string;
  wpProductId: number;
  name: string;
  stockStatus?: string;
  isActive?: boolean;
  stockQuantity?: number;
};

export type SmartBundle = {
  id: string;
  sourceProductId: number;
  sourceProductName: string;
  bundledProductIds: number[];
  bundledProductNames: string[];
  discountPercent: number;
  status: "active" | "paused";
  createdAt: string;
};

const STORAGE_KEY = "woocaplus_smart_bundles";

function loadBundles(): SmartBundle[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SmartBundle[]) : [];
  } catch {
    return [];
  }
}

function saveBundles(list: SmartBundle[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

export default function SmartBundleForm() {
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [sourceId, setSourceId] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [suggestedIds, setSuggestedIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [bundles, setBundles] = useState<SmartBundle[]>([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [effectiveness, setEffectiveness] = useState<{ impressions: number; addAllCount: number; conversionRate: number } | null>(null);
  const [productSearch, setProductSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setBundles(loadBundles());
    const token = localStorage.getItem("accessToken") || "";
    fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/smart-bundles`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null)).then((rows) => {
        if (!Array.isArray(rows)) return;
        setBundles(rows.map((b: any) => ({ id: b.id, sourceProductId: b.sourceProductId, sourceProductName: b.sourceProductName, bundledProductIds: (b.bundledProducts || []).map((p: any) => p.id), bundledProductNames: (b.bundledProducts || []).map((p: any) => p.name), discountPercent: Number(b.discountPercent || 0), status: b.status || "active", createdAt: b.createdAt })));
      }).catch(() => undefined);
    fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/smart-bundles/effectiveness`, { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.ok ? r.json() : null).then((v) => v && setEffectiveness(v)).catch(() => undefined);
    let cancelled = false;
    (async () => {
      setLoadingProducts(true);
      try {
        const res = await woocaplusApi.getProducts(1, 200);
        if (cancelled) return;
        const rows = ((res as any)?.data || []).map((p: any) => ({
          id: String(p.wpProductId ?? p.id),
          wpProductId: Number(p.wpProductId ?? p.id),
          name: String(p.name || `محصول ${p.wpProductId ?? p.id}`),
          stockStatus: String(p.stockStatus || ""),
          isActive: p.isActive !== false,
          stockQuantity: Number(p.stockQuantity || 0),
        }));
        setProducts(rows.filter((p: ProductOption) => {
          const status = String(p.stockStatus || '').toLowerCase();
          return p.wpProductId > 0 && p.isActive !== false && status !== "outofstock" && status !== "out_of_stock" && (status === "instock" || status === "in_stock" || Number(p.stockQuantity || 0) > 0);
        }));
      } catch {
        if (!cancelled) setProducts([]);
      } finally {
        if (!cancelled) setLoadingProducts(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const sourceOptions = useMemo(
    () =>
      products.map((p) => ({
        value: String(p.wpProductId),
        label: p.name,
      })),
    [products],
  );

  const bundleCandidates = useMemo(
    () =>
      products.filter((p) => String(p.wpProductId) !== sourceId),
    [products, sourceId],
  );

  useEffect(() => {
    if (editingId) return;
    setSelectedIds(new Set());
    setSuggestedIds(new Set());
    if (!sourceId) return;

    let cancelled = false;
    // AI/cross-sell suggestions are opt-in. Do not silently select them.

    return () => {
      cancelled = true;
    };
  }, [sourceId, editingId]);

  const requestSuggestions = async () => {
    if (!sourceId) return;
    setSuggestLoading(true);
    try {
      const res: any = await clubApi.crossSell({ minSupport: 2, limit: 30, productId: Number(sourceId) });
      const ids = new Set<string>();
      for (const item of res?.items || []) {
        const p1 = String(item.p1); const p2 = String(item.p2);
        if (p1 === sourceId) ids.add(p2); else if (p2 === sourceId) ids.add(p1);
      }
      setSuggestedIds(ids);
      setSelectedIds(new Set(ids));
    } catch { setError("دریافت پیشنهادهای AI ناموفق بود."); }
    finally { setSuggestLoading(false); }
  };

  const toggleProduct = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!sourceId) {
      setError("محصول خریداری‌شده را انتخاب کنید.");
      return;
    }
    if (selectedIds.size === 0) {
      setError("حداقل یک کالای مکمل را تیک بزنید.");
      return;
    }

    const source = products.find((p) => String(p.wpProductId) === sourceId);
    const bundled = products.filter((p) =>
      selectedIds.has(String(p.wpProductId)),
    );

    setSaving(true);
    try {
      const next: SmartBundle = {
        id: crypto.randomUUID(),
        sourceProductId: Number(sourceId),
        sourceProductName: source?.name || sourceId,
        bundledProductIds: bundled.map((p) => p.wpProductId),
        bundledProductNames: bundled.map((p) => p.name),
        createdAt: new Date().toISOString(),
        discountPercent,
        status: "active",
      };
      const token = localStorage.getItem("accessToken") || "";
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/smart-bundles${editingId ? `/${editingId}` : ""}`, { method: editingId ? "PATCH" : "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ sourceProductId: next.sourceProductId, sourceProductName: next.sourceProductName, discountPercent, bundledProducts: bundled.map((p) => ({ id: p.wpProductId, name: p.name })) }) });
      if (!response.ok) throw new Error("ذخیره باندل در سرور انجام نشد");
      const saved = await response.json();
      const syncResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/plugin/sync-now`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      if (!syncResponse.ok) throw new Error("همگام‌سازی با افزونه انجام نشد");
      const syncResult = await syncResponse.json().catch(() => null);
      if (!syncResult?.success) throw new Error(syncResult?.message || "همگام‌سازی با افزونه انجام نشد");
      next.id = saved.id;
      const list = editingId ? bundles.map((b) => b.id === editingId ? { ...next, id: editingId } : b) : [next, ...bundles];
      saveBundles(list);
      setBundles(list);
      setSourceId("");
      setSelectedIds(new Set());
      setSuggestedIds(new Set());
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ذخیره باندل انجام نشد");
    } finally {
      setSaving(false);
    }
  };

  const removeBundle = async (id: string) => {
    setError(null);
    const token = localStorage.getItem("accessToken") || "";
    try {
      const deleted = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/smart-bundles/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      if (!deleted.ok) throw new Error("حذف باندل در سرور انجام نشد");
      const syncResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/plugin/sync-now`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      const syncResult = await syncResponse.json().catch(() => null);
      if (!syncResponse.ok || !syncResult?.success) throw new Error(syncResult?.message || "همگام‌سازی حذف باندل انجام نشد");
      const list = bundles.filter((b) => b.id !== id);
      saveBundles(list);
      setBundles(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "حذف باندل انجام نشد");
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    await removeBundle(deleteId);
    setDeleteId(null);
  };

  const startEdit = (b: SmartBundle) => {
    setEditingId(b.id); setSourceId(String(b.sourceProductId)); setDiscountPercent(b.discountPercent || 0);
    setSelectedIds(new Set(b.bundledProductIds.map(String))); setSuggestedIds(new Set()); setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const filteredCandidates = bundleCandidates.filter((p) => p.name.toLowerCase().includes(productSearch.trim().toLowerCase()));

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border-base bg-bg-panel-alt p-4 sm:p-6"
      >
        <div className="mb-5 flex items-start gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: `${THEME_COLORS.brand800}15`,
              color: THEME_COLORS.brand800,
            }}
          >
            <Package size={20} />
          </span>
          <div>
            <h2 className="text-sm font-bold text-text-primary sm:text-base">
              تعریف باندل هوشمند
            </h2>
            <p className="mt-1 text-xs text-text-muted">
              محصول خریداری‌شده را انتخاب کنید و کالاهای مکمل را برای پیشنهاد
              هم‌زمان تیک بزنید (مثلاً کرم پایه ← کرم دور چشم).
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <label className="block text-[13px] font-medium text-text-secondary">درصد تخفیف باندل (اختیاری)
            <input type="number" min={0} max={90} value={discountPercent} onChange={(e) => setDiscountPercent(Math.min(90, Math.max(0, Number(e.target.value))))} className="mt-2 w-full rounded-xl border border-border-base bg-bg-panel px-3 py-2 text-sm" />
          </label>
          <CustomDropdown
            label="انتخاب محصول خریداری‌شده"
            placeholder={
              loadingProducts ? "در حال بارگذاری..." : "محصول را انتخاب کنید"
            }
            options={sourceOptions}
            value={sourceId}
            onChange={setSourceId}
            searchable
            searchPlaceholder="جستجوی محصول..."
            required
          />

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label className="text-[13px] font-medium text-text-secondary">
                باند شود با
                <span className="text-danger"> *</span>
              </label>
              <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={requestSuggestions} disabled={!sourceId || suggestLoading} className="inline-flex items-center gap-1 rounded-lg border border-brand-700/30 px-2 py-1 text-[11px] font-medium text-brand-900 disabled:opacity-50">
                <Sparkles size={12} /> {suggestLoading ? "در حال پیشنهاد..." : "پیشنهادهای AI"}
              </button>
              {sourceId && filteredCandidates.length > 0 && <button type="button" onClick={() => setSelectedIds(new Set(filteredCandidates.map((p) => String(p.wpProductId))))} className="text-[11px] text-info">انتخاب همه</button>}
              {selectedIds.size > 0 && <button type="button" onClick={() => setSelectedIds(new Set())} className="text-[11px] text-danger">حذف همه</button>}
              </div>
              {suggestLoading && (
                <span className="flex items-center gap-1.5 text-[11px] text-text-muted">
                  <Loader2 size={12} className="animate-spin" />
                  پیشنهاد از تاریخچه خرید...
                </span>
              )}
              {!suggestLoading && suggestedIds.size > 0 && (
                <span className="flex items-center gap-1 text-[11px] font-medium text-brand">
                  <Sparkles size={12} />
                  {suggestedIds.size.toLocaleString("fa-IR")} پیشنهاد از
                  تاریخچه
                </span>
              )}
            </div>

            <div className="mb-2 flex items-center gap-2 rounded-xl border border-border-base bg-bg-panel px-3 py-2">
              <Search size={15} className="text-text-muted" />
              <input value={productSearch} onChange={(e) => setProductSearch(e.target.value)} placeholder="جستجوی محصول مکمل..." className="w-full bg-transparent text-xs outline-none" />
            </div>
            <div className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-border-base bg-bg-panel p-3 custom-scrollbar">
              {loadingProducts ? (
                <p className="py-6 text-center text-xs text-text-muted">
                  در حال دریافت لیست کالا...
                </p>
              ) : !sourceId ? (
                <p className="py-6 text-center text-xs text-text-muted">
                  ابتدا محصول خریداری‌شده را انتخاب کنید.
                </p>
              ) : filteredCandidates.length === 0 ? (
                <p className="py-6 text-center text-xs text-text-muted">
                  کالای دیگری برای باند یافت نشد.
                </p>
              ) : (
                filteredCandidates.map((p) => {
                  const id = String(p.wpProductId);
                  const suggested = suggestedIds.has(id);
                  return (
                    <div
                      key={id}
                      className={`flex items-center justify-between gap-2 rounded-lg px-2 py-2 ${
                        suggested ? "bg-bg-brand-soft/60" : ""
                      }`}
                    >
                      <CustomCheckbox
                        label={p.name}
                        checked={selectedIds.has(id)}
                        onChange={() => toggleProduct(id)}
                      />
                      {suggested && (
                        <span className="shrink-0 text-[10px] font-medium text-brand">
                          پیشنهاد تاریخچه
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {error && <ValidationError message={error} show />}

          <Button type="submit" disabled={saving || loadingProducts} variant="primary" size="lg" hideIcon className="inline-flex items-center justify-center gap-2 px-5 py-2.5">
            {saving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {editingId ? "ویرایش باندل" : "ذخیره باندل"}
          </Button>
        </div>
      </form>
      {effectiveness && <div className="rounded-2xl border border-border-base bg-bg-panel-alt p-4 text-sm text-text-secondary">اثربخشی: نمایش {effectiveness.impressions.toLocaleString("fa-IR")}، افزودن همه {effectiveness.addAllCount.toLocaleString("fa-IR")}، نرخ تبدیل {(effectiveness.conversionRate * 100).toLocaleString("fa-IR")}٪</div>}

      <div className="rounded-2xl border border-border-base bg-bg-panel-alt p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Link2 size={18} style={{ color: THEME_COLORS.brand800 }} />
          <h3 className="text-sm font-bold text-text-primary">
            باندل‌های ذخیره‌شده
          </h3>
        </div>

        {bundles.length === 0 ? (
          <p className="py-8 text-center text-xs text-text-muted">
            هنوز باندلی تعریف نشده است.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border-base">
          <table className="min-w-full text-right text-xs">
            <thead className="bg-bg-header-alt text-text-secondary"><tr><th className="px-3 py-3">محصول اصلی</th><th className="px-3 py-3">محصولات مکمل</th><th className="px-3 py-3">تخفیف</th><th className="px-3 py-3">وضعیت</th><th className="px-3 py-3">تاریخ</th><th className="px-3 py-3">عملیات</th></tr></thead>
            <tbody>
            {bundles.map((b) => (
              <tr
                key={b.id}
                className="border-t border-border-base bg-bg-panel"
              >
                <td className="px-3 py-3 font-semibold text-text-primary">{b.sourceProductName}<div className="mt-1 text-[10px] text-text-muted">ID: {b.sourceProductId}</div></td>
                <td className="max-w-[300px] px-3 py-3 text-text-secondary">{b.bundledProductNames.join("، ")}</td>
                <td className="px-3 py-3">{Number(b.discountPercent || 0).toLocaleString("fa-IR")}٪</td>
                <td className="px-3 py-3">{b.status === "paused" ? "غیرفعال" : "فعال"}</td>
                <td className="px-3 py-3 text-text-muted">{b.createdAt ? new Date(b.createdAt).toLocaleDateString("fa-IR") : "—"}</td>
                <td className="px-3 py-3"><div className="flex gap-2"><Button type="button" onClick={() => startEdit(b)} variant="primary" size="sm" hideIcon className="inline-flex items-center gap-1 px-2"><Pencil size={13} /> ویرایش</Button><Button type="button" onClick={() => setDeleteId(b.id)} variant="danger" size="sm" hideIcon className="px-2">حذف</Button></div></td>
              </tr>
            ))}
            </tbody>
          </table>
          </div>
        )}
      </div>
      <ConfirmModal
        open={!!deleteId}
        title="حذف باندل"
        description="آیا از حذف این باندل از پنل و فروشگاه اطمینان دارید؟"
        warning="این عملیات قابل بازگشت نیست."
        confirmText="بله، حذف شود"
        cancelText="انصراف"
        tone="danger"
        onConfirm={confirmDelete}
        onClose={() => setDeleteId(null)}
      />
    </div>
  );
}
