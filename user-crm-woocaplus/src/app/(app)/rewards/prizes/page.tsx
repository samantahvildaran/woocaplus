"use client";
import Button from "@/components/ui/Button";

import { useMemo, useState, useEffect } from "react";
import PageHeader from "@/components/ui/PageHeader";
import {
  Plus,
  Trash2,
  Edit3,
  Gift,
  Coins,
  BadgePercent,
  PackageSearch,
  Loader2,
  Banknote,
  Package,
  Percent,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import CustomDropdown, { DropdownOption } from "@/components/ui/CustomDropdown";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import JalaliDatePicker from "@/components/ui/JalaliDatePicker";
import {
  initialPrizes,
  type Prize,
  type PrizeType,
} from "@/data/rewardsPrizesData";
import { THEME_COLORS } from "@/constants/themeColors";
import { woocaplusApi } from "@/lib/woocaplus-api";

type ProductOption = { id: number; name: string };

async function fetchProducts(q: string): Promise<ProductOption[]> {
  const response = await woocaplusApi.getProducts(1, 100);
  const qq = q.trim().toLowerCase();
  return (response.data || []).map((p: any) => ({ id: Number(p.id ?? p.wpProductId), name: String(p.name || p.title || `محصول ${p.id}`) }))
    .filter((p) => Number.isInteger(p.id) && p.id > 0 && (!qq || p.name.toLowerCase().includes(qq))).slice(0, 20);
}

const toFa = (n: number) => n.toLocaleString("fa-IR");

const getTodayJalali = (): string => {
  const parts = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const readPart = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value || "";

  return `${readPart("year")}-${readPart("month")}-${readPart("day")}`;
};

function nextId() {
  return Math.random().toString(36).slice(2, 10);
}

const prizeTypeOptions: DropdownOption[] = [
  { value: "cash", label: "نقدی", icon: Banknote },
  { value: "product", label: "کالا", icon: Package },
  { value: "discount", label: "تخفیف", icon: Percent },
];

// Modal Component
interface DeletePrizeModalProps {
  prize: Prize;
  onClose: () => void;
  onConfirm: () => void;
}

function DeletePrizeModal({
  prize,
  onClose,
  onConfirm,
}: DeletePrizeModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200"
      style={{ backgroundColor: THEME_COLORS.overlayBg }}
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-border-base bg-bg-panel-alt shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          dir="rtl"
          className="flex items-center gap-2 px-6 py-4"
          style={{
            background: `linear-gradient(to right, ${THEME_COLORS.danger}, #dc2626)`,
          }}
        >
          <Button onClick={onClose} variant="ghost" size="icon" hideIcon className="p-1">
            <X size={20} />
          </Button>
          <h2 className="text-lg font-bold text-white">حذف جایزه</h2>
        </div>

        <div className="p-6" dir="rtl">
          <div className="mb-6 flex items-center gap-3">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-full bg-[${THEME_COLORS.danger}]/10`}
            >
              <Trash2 size={24} className={`text-[${THEME_COLORS.danger}]`} />
            </div>

            <div>
              <p className="font-semibold text-text-primary">
                آیا از حذف این جایزه اطمینان دارید؟
              </p>
              <p className="mt-1 text-sm text-text-secondary">
                حداقل امتیاز: {toFa(prize.minPoints)} - تعداد:{" "}
                {toFa(prize.winnersCount)} نفر
              </p>
            </div>
          </div>

          <div
            className={`mb-6 rounded-xl border border-[${THEME_COLORS.warn}]/40 bg-[${THEME_COLORS.warn}]/10 p-4`}
          >
            <p className={`text-sm text-[${THEME_COLORS.warn}]`}>
              این عملیات قابل بازگشت نیست و تمام اطلاعات مربوط به این جایزه حذف
              خواهد شد.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3">
            <Button onClick={onConfirm} variant="danger" size="lg" hideIcon>
              حذف جایزه
            </Button>

            <Button onClick={onClose} variant="secondary" size="lg" hideIcon>
              انصراف
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RewardsPrizesPage() {
  const [items, setItems] = useState<Prize[]>(initialPrizes);
  const [deletingPrize, setDeletingPrize] = useState<Prize | null>(null);

  const [minPoints, setMinPoints] = useState("");
  const [type, setType] = useState<PrizeType | "">("");

  const [cashAmount, setCashAmount] = useState("");

  const [productQuery, setProductQuery] = useState("");
  const [productLoading, setProductLoading] = useState(false);
  const [productOptions, setProductOptions] = useState<ProductOption[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [isFreeShipping, setIsFreeShipping] = useState(false);
  const [payPercent, setPayPercent] = useState("");

  const [discountPercent, setDiscountPercent] = useState("");

  const [winnersCount, setWinnersCount] = useState("");
  const [endAt, setEndAt] = useState<string>(() => getTodayJalali());

  useEffect(() => {
    let active = true;
    (async () => {
      setProductLoading(true);
      try {
        const res = await fetchProducts(productQuery);
        if (active) setProductOptions(res);
      } finally {
        if (active) setProductLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [productQuery]);

  const typeLabel = (t: PrizeType) =>
    t === "cash" ? "نقدی" : t === "product" ? "کالا" : "تخفیف";

  const typeBadge = (t: PrizeType) => {
    const base = "rounded-full px-3 py-1.5 text-xs font-medium";
    if (t === "cash")
      return `${base} bg-[${THEME_COLORS.success}]/10 text-[${THEME_COLORS.success}]`;
    if (t === "product")
      return `${base} bg-[${THEME_COLORS.brand800}]/10 text-[${THEME_COLORS.brand800}]`;
    return `${base} bg-[${THEME_COLORS.warn}]/10 text-[${THEME_COLORS.warn}]`;
  };

  const valueText = (p: Prize) => {
    if (p.type === "cash") return `${toFa(p.cashAmount || 0)} تومان`;
    if (p.type === "discount") return `${toFa(p.discountPercent || 0)}٪ تخفیف`;
    const free = p.isFreeShipping
      ? "رایگان"
      : `${toFa(p.payPercent || 0)}٪ پرداخت`;
    const count = p.productIds?.length || 0;
    return `${toFa(count)} کالا، ${free}`;
  };

  const canCreate = useMemo(() => {
    const minPointsValue = Number(minPoints);
    const winnersCountValue = Number(winnersCount);
    const cashAmountValue = Number(cashAmount);
    const discountPercentValue = Number(discountPercent);
    const payPercentValue = Number(payPercent);

    if (!type) return false;
    if (!minPoints.trim() || !Number.isFinite(minPointsValue) || minPointsValue < 0)
      return false;
    if (
      !winnersCount.trim() ||
      !Number.isInteger(winnersCountValue) ||
      winnersCountValue < 1
    )
      return false;
    if (!endAt) return false;

    if (type === "cash") {
      return (
        cashAmount.trim() !== "" &&
        Number.isFinite(cashAmountValue) &&
        cashAmountValue > 0
      );
    }

    if (type === "discount") {
      return (
        discountPercent.trim() !== "" &&
        Number.isFinite(discountPercentValue) &&
        discountPercentValue > 0 &&
        discountPercentValue <= 100
      );
    }

    if (selectedProductIds.length === 0) return false;
    if (
      !isFreeShipping &&
      (payPercent.trim() === "" ||
        !Number.isFinite(payPercentValue) ||
        payPercentValue <= 0 ||
        payPercentValue > 100)
    )
      return false;

    return true;
  }, [
    minPoints,
    winnersCount,
    endAt,
    type,
    cashAmount,
    discountPercent,
    selectedProductIds,
    isFreeShipping,
    payPercent,
  ]);

  const resetTypeFields = (t: PrizeType) => {
    setCashAmount("");
    setDiscountPercent("");
    setSelectedProductIds([]);
    setIsFreeShipping(false);
    setPayPercent("");
    setProductQuery("");

    if (t !== "product") {
      setProductOptions([]);
    }
  };

  const createPrize = () => {
    if (!canCreate || !type) return;

    const createdAt = new Date().toLocaleDateString("fa-IR");

    const p: Prize = {
      id: nextId(),
      minPoints: Number(minPoints),
      type,
      winnersCount: Number(winnersCount),
      endAt,
      createdAt,

      cashAmount: type === "cash" ? Number(cashAmount) : undefined,
      discountPercent:
        type === "discount" ? Number(discountPercent) : undefined,
      productIds: type === "product" ? selectedProductIds : undefined,
      isFreeShipping: type === "product" ? isFreeShipping : undefined,
      payPercent:
        type === "product" && !isFreeShipping ? Number(payPercent) : undefined,
    };

    setItems((prev) => [p, ...prev]);
    setMinPoints("");
    setType("");
    setCashAmount("");
    setProductQuery("");
    setProductOptions([]);
    setSelectedProductIds([]);
    setIsFreeShipping(false);
    setPayPercent("");
    setDiscountPercent("");
    setWinnersCount("");
    setEndAt(getTodayJalali());
  };

  const confirmDelete = () => {
    if (deletingPrize) {
      setItems((prev) => prev.filter((x) => x.id !== deletingPrize.id));
      setDeletingPrize(null);
    }
  };

  return (
    <>
      <div className="min-h-screen bg-bg-page p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-[1600px] space-y-6">
          <PageHeader
            title="جوایز و پاداش"
            subtitle="تعریف جایزه بر اساس امتیاز، سپس استفاده در قرعه‌کشی"
          />

          <div className="rounded-2xl border border-border-base bg-bg-panel p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg bg-[${THEME_COLORS.brand800}]/10`}
              >
                <Gift size={18} className={`text-[${THEME_COLORS.brand800}]`} />
              </div>
              <h2 className="text-lg font-bold text-text-primary">
                ایجاد جایزه
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-3">
                <label className="mb-2 block text-xs text-text-muted">
                  حداقل امتیاز
                </label>
                <input
                  type="number"
                  value={minPoints}
                  onChange={(e) => setMinPoints(e.target.value)}
                  placeholder="مثلاً ۲۰۰"
                  min="0"
                  className={`h-11 w-full rounded-2xl border border-border-base bg-bg-page px-4 text-sm text-text-primary outline-none focus:border-[${THEME_COLORS.brand800}] focus:ring-4 focus:ring-[${THEME_COLORS.brand800}]/10`}
                />
              </div>

              <div className="md:col-span-3">
                <CustomDropdown
                  label="نوع جوایز"
                  placeholder="انتخاب نوع"
                  options={prizeTypeOptions}
                  value={type}
                  onChange={(v) => {
                    const t = v as PrizeType;
                    setType(t);
                    resetTypeFields(t);
                  }}
                />
              </div>

              <div className="md:col-span-3">
                <label className="mb-2 block text-xs text-text-muted">
                  تعداد جوایز
                </label>
                <input
                  type="number"
                  value={winnersCount}
                  onChange={(e) => setWinnersCount(e.target.value)}
                  placeholder="مثلاً ۳"
                  min="1"
                  className={`h-11 w-full rounded-2xl border border-border-base bg-bg-page px-4 text-sm text-text-primary outline-none focus:border-[${THEME_COLORS.brand800}] focus:ring-4 focus:ring-[${THEME_COLORS.brand800}]/10`}
                />
              </div>

              <div className="md:col-span-3">
                <JalaliDatePicker
                  label="تاریخ پایان"
                  required
                  value={endAt}
                  onChange={setEndAt}
                  placeholder="انتخاب تاریخ پایان"
                />
              </div>

              {type === "cash" && (
                <div className="md:col-span-6">
                  <label className="mb-2 block text-xs text-text-muted">
                    مبلغ جایزه (تومان)
                  </label>
                  <div className="relative">
                    <Coins
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted"
                    />
                    <input
                      type="number"
                      value={cashAmount}
                      onChange={(e) => setCashAmount(e.target.value)}
                      placeholder="مبلغ جایزه را وارد کنید"
                      min="1"
                      className={`h-11 w-full rounded-2xl border border-border-base bg-bg-page pr-4 pl-11 text-sm text-text-primary outline-none focus:border-[${THEME_COLORS.brand800}] focus:ring-4 focus:ring-[${THEME_COLORS.brand800}]/10`}
                    />
                  </div>
                </div>
              )}

              {type === "discount" && (
                <div className="md:col-span-6">
                  <label className="mb-2 block text-xs text-text-muted">
                    درصد تخفیف
                  </label>
                  <div className="relative">
                    <BadgePercent
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted"
                    />
                    <input
                      type="number"
                      value={discountPercent}
                      onChange={(e) => setDiscountPercent(e.target.value)}
                      placeholder="درصد تخفیف را وارد کنید"
                      min="1"
                      max="100"
                      className={`h-11 w-full rounded-2xl border border-border-base bg-bg-page pr-4 pl-11 text-sm text-text-primary outline-none focus:border-[${THEME_COLORS.brand800}] focus:ring-4 focus:ring-[${THEME_COLORS.brand800}]/10`}
                    />
                  </div>
                </div>
              )}

              {type === "product" && (
                <>
                  <div className="md:col-span-6">
                    <label className="mb-2 block text-xs text-text-muted">
                      انتخاب کالاها (از سایت)
                    </label>
                    <div className="relative">
                      <PackageSearch
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted"
                      />
                      <input
                        type="text"
                        value={productQuery}
                        onChange={(e) => setProductQuery(e.target.value)}
                        placeholder="جستجوی کالا..."
                        className={`h-11 w-full rounded-2xl border border-border-base bg-bg-page pr-4 pl-11 text-sm text-text-primary outline-none placeholder:text-text-subtle focus:border-[${THEME_COLORS.brand800}] focus:ring-4 focus:ring-[${THEME_COLORS.brand800}]/10`}
                      />
                    </div>

                    <div className="mt-2 rounded-2xl border border-border-base bg-bg-page p-2">
                      {productLoading ? (
                        <div className="flex items-center gap-2 p-2 text-sm text-text-muted">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          در حال دریافت کالاها...
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {productOptions.map((p) => {
                            const selected = selectedProductIds.includes(p.id);
                            return (
                              <button key={p.id} type="button" onClick={() => { setSelectedProductIds((prev) => selected ? prev.filter((x) => x !== p.id) : [...prev, p.id], ); }} className={cn( "rounded-xl border px-3 py-2 text-xs font-medium transition-all", selected ? `border-[${THEME_COLORS.brand800}] bg-[${THEME_COLORS.brand800}]/10 text-[${THEME_COLORS.brand800}]` : `border-border-base bg-bg-panel text-text-secondary hover:border-[${THEME_COLORS.brand800}] hover:text-[${THEME_COLORS.brand800}]`, )}>
                                {p.name}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="md:col-span-6">
                    <label className="mb-2 block text-xs text-text-muted">
                      درصد پرداخت
                    </label>

                    <div className="rounded-2xl border border-border-base bg-bg-page p-4">
                      <CustomCheckbox
                        label="رایگان"
                        checked={isFreeShipping}
                        onChange={setIsFreeShipping}
                      />

                      {!isFreeShipping && (
                        <div className="mt-3">
                          <input
                            type="number"
                            value={payPercent}
                            onChange={(e) => setPayPercent(e.target.value)}
                            min="1"
                            max="100"
                            className={`h-11 w-full rounded-2xl border border-border-base bg-bg-panel px-4 text-sm text-text-primary outline-none focus:border-[${THEME_COLORS.brand800}] focus:ring-4 focus:ring-[${THEME_COLORS.brand800}]/10`}
                            placeholder="مثلا 30"
                          />
                          <p className="mt-2 text-xs text-text-muted">
                            درصد پرداختی مشتری (۱ تا ۱۰۰)
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              <div className="md:col-span-12 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  onClick={createPrize}
                  disabled={!canCreate}
                  variant="primary"
                  icon={Plus}
                  className="px-4 py-2.5"
                >
                  ایجاد
                </Button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border-base bg-bg-panel p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-text-primary">
              لیست جوایز
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead>
                  <tr className="text-xs text-text-muted">
                    <th className="p-3">حداقل امتیاز</th>
                    <th className="p-3">نوع</th>
                    <th className="p-3">جزئیات</th>
                    <th className="p-3">تعداد</th>
                    <th className="p-3">تاریخ پایان</th>
                    <th className="p-3">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-base/60">
                  {items.map((p) => (
                    <tr key={p.id} className="text-text-secondary">
                      <td className="p-3">{toFa(p.minPoints)}</td>
                      <td className="p-3">
                        <span className={typeBadge(p.type)}>
                          {typeLabel(p.type)}
                        </span>
                      </td>
                      <td className="p-3 text-text-primary">{valueText(p)}</td>
                      <td className="p-3">{toFa(p.winnersCount)} نفر</td>
                      <td className="p-3">{p.endAt}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            title="ویرایش جایزه"
                            aria-label="ویرایش جایزه"
                            onClick={() => console.log("Edit prize", p.id)}
                            variant="pending"
                            size="icon"
                            icon={Edit3}
                          />
                          <Button
                            type="button"
                            title="حذف جایزه"
                            aria-label="حذف جایزه"
                            onClick={() => setDeletingPrize(p)}
                            variant="danger"
                            size="icon"
                            icon={Trash2}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {items.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-6 text-center text-text-muted"
                      >
                        هنوز جایزه‌ای ایجاد نشده است.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {deletingPrize && (
        <DeletePrizeModal
          prize={deletingPrize}
          onClose={() => setDeletingPrize(null)}
          onConfirm={confirmDelete}
        />
      )}
    </>
  );
}
