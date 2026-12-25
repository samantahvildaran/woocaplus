import type { CampaignApiRow } from "@/lib/club-api";
import type {
  MembershipLevel,
  Promotion,
  PromotionScheduleStatus,
  PromotionTarget,
  PromotionType,
} from "@/data/promotions";

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return Array.from(
    new Set(
      value
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter(Boolean),
    ),
  );
}

function normalizeLevels(value: unknown): MembershipLevel[] {
  const levels = normalizeStringArray(value);
  return levels.length ? levels : ["all"];
}

function normalizeIsoDate(value: unknown, fallback: string): string {
  if (typeof value !== "string" || !value.trim()) {
    return fallback;
  }

  const parsed = new Date(value);

  if (!Number.isFinite(parsed.getTime())) {
    return fallback;
  }

  return parsed.toISOString();
}

function normalizeNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function resolveScheduleStatus(
  row: CampaignApiRow,
  startDate: string,
  endDate: string,
): PromotionScheduleStatus {
  if (
    row.scheduleStatus === "scheduled" ||
    row.scheduleStatus === "running" ||
    row.scheduleStatus === "expired" ||
    row.scheduleStatus === "ended"
  ) {
    return row.scheduleStatus;
  }

  if (row.rawStatus === "ended") {
    return "ended";
  }

  const now = Date.now();
  const startsAt = new Date(startDate).getTime();
  const endsAt = new Date(endDate).getTime();

  if (endsAt < now) {
    return "expired";
  }

  if (startsAt > now) {
    return "scheduled";
  }

  return "running";
}

export function campaignRowToPromotion(row: CampaignApiRow): Promotion {
  const promotion = row.metadata?.promotion || {};

  const nowIso = new Date().toISOString();
  const createdAt = normalizeIsoDate(row.createdAt, nowIso);
  const updatedAt = normalizeIsoDate(row.updatedAt, createdAt);
  const startDate = normalizeIsoDate(row.startAt, createdAt);
  const endDate = normalizeIsoDate(row.endAt, updatedAt);

  const activationStatus = row.rawStatus === "active" ? "active" : "inactive";

  const scheduleStatus = resolveScheduleStatus(row, startDate, endDate);

  const discountPercentage =
    promotion.discountPercentage === null ||
    promotion.discountPercentage === undefined
      ? undefined
      : normalizeNumber(promotion.discountPercentage);

  const discountAmount =
    promotion.discountAmount === null || promotion.discountAmount === undefined
      ? undefined
      : normalizeNumber(promotion.discountAmount);

  const usageLimit =
    promotion.usageLimit === null || promotion.usageLimit === undefined
      ? undefined
      : normalizeNumber(promotion.usageLimit);

  return {
    id: row.id,
    name: row.name || row.title,
    description: row.description || "",
    type:
      promotion.type === "fixed"
        ? "fixed"
        : ("percentage" satisfies PromotionType),
    target:
      promotion.target === "specific-products" ||
      promotion.target === "categories"
        ? (promotion.target as PromotionTarget)
        : "all-products",
    discountPercentage,
    discountAmount,
    minPurchase: normalizeNumber(promotion.minPurchase),
    membershipTierIds: normalizeStringArray(promotion.membershipTierIds),
    membershipLevels: normalizeLevels(promotion.membershipLevels),
    imageUrl:
      typeof promotion.imageUrl === "string" && promotion.imageUrl.trim()
        ? promotion.imageUrl.trim()
        : undefined,
    startDate,
    endDate,
    activationStatus,
    scheduleStatus,
    status:
      activationStatus === "inactive"
        ? "inactive"
        : scheduleStatus === "scheduled"
          ? "scheduled"
          : scheduleStatus === "expired"
            ? "expired"
            : scheduleStatus === "ended"
              ? "ended"
              : "active",
    usageCount: normalizeNumber(row.stats?.grantCount),
    usageLimit,
    createdAt,
    updatedAt,
    rawStatus: row.rawStatus,
    metadata: row.metadata || {},
    stats: row.stats || {},
  };
}
