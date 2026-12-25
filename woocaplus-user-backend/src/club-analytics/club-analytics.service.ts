import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Repository } from 'typeorm';
import { CategoryRepurchaseSetting } from './entities/category-repurchase-setting.entity';
import { OrderLineItem } from './entities/order-line-item.entity';
import { Occasion } from './entities/occasion.entity';
import { Campaign } from './entities/campaign.entity';
import { CampaignGrant } from './entities/campaign-grant.entity';
import { SiteSession } from './entities/site-session.entity';
import { AbandonedCart } from './entities/abandoned-cart.entity';
import { LoyaltySettings } from '../loyalty/entities/loyalty-settings.entity';
import { LoyaltyTier } from '../loyalty/entities/loyalty-tier.entity';
import { Customer } from '../customers/entities/customer.entity';
import { Order, OrderStatus } from '../customers/entities/order.entity';
import { Product } from '../products/entities/product.entity';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';

const SALE_STATUSES = [OrderStatus.COMPLETED, OrderStatus.PROCESSING];

@Injectable()
export class ClubAnalyticsService {
  private readonly cache = new Map<string, { at: number; data: any }>();
  private readonly cacheTtlMs = 90_000;
  private readonly cacheMaxKeys = 500;

  constructor(
    @InjectRepository(CategoryRepurchaseSetting)
    private readonly categorySettings: Repository<CategoryRepurchaseSetting>,
    @InjectRepository(OrderLineItem)
    private readonly lineItems: Repository<OrderLineItem>,
    @InjectRepository(Occasion)
    private readonly occasions: Repository<Occasion>,
    @InjectRepository(Campaign)
    private readonly campaigns: Repository<Campaign>,
    @InjectRepository(CampaignGrant)
    private readonly campaignGrants: Repository<CampaignGrant>,
    @InjectRepository(SiteSession)
    private readonly sessions: Repository<SiteSession>,
    @InjectRepository(AbandonedCart)
    private readonly abandonedCarts: Repository<AbandonedCart>,
    @InjectRepository(LoyaltySettings)
    private readonly loyaltySettings: Repository<LoyaltySettings>,
    @InjectRepository(LoyaltyTier)
    private readonly tiers: Repository<LoyaltyTier>,
    @InjectRepository(Customer)
    private readonly customers: Repository<Customer>,
    @InjectRepository(Order)
    private readonly orders: Repository<Order>,
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
  ) {}

  private cached<T>(key: string, loader: () => Promise<T>): Promise<T> {
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < this.cacheTtlMs) {
      this.cache.delete(key);
      this.cache.set(key, hit);
      return Promise.resolve(hit.data as T);
    }
    return loader().then((data) => {
      if (this.cache.size >= this.cacheMaxKeys) {
        const oldest = this.cache.keys().next().value;
        if (oldest) this.cache.delete(oldest);
      }
      this.cache.set(key, { at: Date.now(), data });
      return data;
    });
  }

  private clearCampaignCache(userId: string) {
    this.cache.delete(`campaigns-overview:${userId}`);
  }

  private parseRange(from?: string, to?: string, defaultDays = 30) {
    const end = to ? new Date(to) : new Date();
    const start = from
      ? new Date(from)
      : new Date(end.getTime() - defaultDays * 86400000);
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) {
      throw new BadRequestException('بازه زمانی نامعتبر است');
    }
    if (start.getTime() > end.getTime()) {
      throw new BadRequestException('تاریخ پایان باید بعد از تاریخ شروع باشد');
    }
    return { start, end };
  }

  private async getOrCreateLoyaltySettings(userId: string) {
    let s = await this.loyaltySettings.findOne({ where: { userId } });
    if (!s) {
      s = await this.loyaltySettings.save(
        this.loyaltySettings.create({
          userId,
          user: { id: userId } as any,
          pointValue: 0,
          pointsUnit: 1,
          amountPerUnit: 0,
          currency: 'IRT',
          isActive: true,
          earningEnabled: true,
          redeemEnabled: true,
          rankingPeriodDays: null,
          churnDays: 90,
        }),
      );
    }
    return s;
  }

  // ─── Category repurchase settings ─────────────────────────────

  async listCategoriesWithRepurchase(userId: string) {
    const [fromProducts, settings] = await Promise.all([
      this.products.query(
        `SELECT DISTINCT TRIM(cat) AS name FROM products p CROSS JOIN LATERAL unnest(string_to_array(COALESCE(p.categories, ''), ',')) AS cat WHERE p."userId" = $1 AND p.categories IS NOT NULL AND p.categories <> '' AND TRIM(cat) <> '' ORDER BY 1`,
        [userId],
      ),
      this.categorySettings.find({ where: { userId } }),
    ]);
    const map = new Map(
      settings.map((s) => [s.categoryName, s.repurchaseDays]),
    );
    const names = [
      ...new Set<string>(
        fromProducts
          .map((r: any) => String(r.name || '').trim())
          .filter(Boolean)
          .concat(settings.map((s) => s.categoryName)),
      ),
    ].sort((a, b) => a.localeCompare(b, 'fa'));
    return names.map((categoryName: string) => ({
      categoryName,
      repurchaseDays: map.get(categoryName) ?? null,
    }));
  }

  async upsertCategoryRepurchase(
    userId: string,
    categoryName: string,
    repurchaseDays: number,
  ) {
    const name = categoryName?.trim();
    if (!name) throw new BadRequestException('نام دسته الزامی است');
    const days = Math.floor(Number(repurchaseDays));
    if (!Number.isFinite(days) || days < 1) {
      throw new BadRequestException('مدت خرید بعدی باید حداقل ۱ روز باشد');
    }
    let row = await this.categorySettings.findOne({
      where: { userId, categoryName: name },
    });
    if (row) {
      row.repurchaseDays = days;
    } else {
      row = this.categorySettings.create({
        userId,
        categoryName: name,
        repurchaseDays: days,
      });
    }
    return this.categorySettings.save(row);
  }

  async deleteCategoryRepurchase(userId: string, categoryName: string) {
    await this.categorySettings.delete({ userId, categoryName });
    return { success: true };
  }

  // ─── Ranking / churn settings ─────────────────────────────────

  async getAnalyticsSettings(userId: string) {
    const s = await this.getOrCreateLoyaltySettings(userId);
    return {
      rankingPeriodDays: s.rankingPeriodDays,
      churnDays: s.churnDays ?? 90,
    };
  }

  async updateAnalyticsSettings(
    userId: string,
    body: { rankingPeriodDays?: number | null; churnDays?: number },
  ) {
    const s = await this.getOrCreateLoyaltySettings(userId);
    if (body.rankingPeriodDays !== undefined) {
      if (body.rankingPeriodDays === null) {
        s.rankingPeriodDays = null;
      } else {
        const d = Math.floor(Number(body.rankingPeriodDays));
        if (!Number.isFinite(d) || d < 1) {
          throw new BadRequestException('دوره رتبه‌بندی نامعتبر است');
        }
        s.rankingPeriodDays = d;
      }
    }
    if (body.churnDays !== undefined) {
      const d = Math.floor(Number(body.churnDays));
      if (!Number.isFinite(d) || d < 1) {
        throw new BadRequestException('آستانه ریزش نامعتبر است');
      }
      s.churnDays = d;
    }
    await this.loyaltySettings.save(s);
    return this.getAnalyticsSettings(userId);
  }

  // ─── Sales reports ────────────────────────────────────────────

  async salesByProduct(
    userId: string,
    opts: {
      from?: string;
      to?: string;
      sortBy?: 'qty' | 'amount';
      limit?: number;
    },
  ) {
    const { start, end } = this.parseRange(opts.from, opts.to, 30);
    const sortBy = opts.sortBy === 'amount' ? 'amount' : 'qty';
    const limit = Math.min(Math.max(Number(opts.limit || 50), 1), 200);
    const cacheKey = `sales-product:${userId}:${start.toISOString()}:${end.toISOString()}:${sortBy}:${limit}`;
    return this.cached(cacheKey, async () => {
      const rows = await this.lineItems.query(
        `
        WITH sales AS (
          SELECT
            oli."wpProductId" AS "wpProductId",
            MAX(p.name) AS "productName",
            SUM(oli.quantity)::int AS qty,
            SUM(oli."lineTotal")::numeric AS amount,
            (SUM(oli."lineTotal") / NULLIF(SUM(oli.quantity), 0))::numeric AS "averageUnitValue",
            MIN(oli."orderedAt") AS "firstSoldAt"
          FROM order_line_items oli
          INNER JOIN products p
            ON p."userId" = oli."userId"
            AND p."wpProductId" = oli."wpProductId"
          WHERE oli."userId" = $1
            AND oli."orderStatus" = ANY($2)
            AND oli."orderedAt" >= $3
            AND oli."orderedAt" <= $4
          GROUP BY oli."wpProductId"
        ),
        with_avg AS (
          SELECT
            s.*,
            p."createdAt" AS "productCreatedAt",
            CASE
              WHEN p."createdAt" IS NULL THEN NULL
              ELSE EXTRACT(EPOCH FROM (s."firstSoldAt" - p."createdAt")) / 86400.0
            END AS "daysToFirstSale",
            CASE
              WHEN p."createdAt" IS NULL THEN NULL
              ELSE EXTRACT(EPOCH FROM (s."firstSoldAt" - p."createdAt")) / 86400.0
            END AS "avgDaysToSale"
          FROM sales s
          INNER JOIN products p
            ON p."userId" = $1 AND p."wpProductId" = s."wpProductId"
        )
        SELECT *
        FROM with_avg
        ORDER BY ${sortBy === 'amount' ? 'amount' : 'qty'} DESC NULLS LAST, "wpProductId" ASC
        LIMIT $5
        `,
        [userId, SALE_STATUSES, start, end, limit],
      );
      const extremes = await this.lineItems.query(
        `
        SELECT
          (SELECT json_build_object('wpProductId', "wpProductId", 'productName', "productName", 'qty', qty, 'amount', amount)
           FROM (
             SELECT "wpProductId", MAX("productName") AS "productName", SUM(quantity)::int AS qty, SUM("lineTotal") AS amount
             FROM order_line_items
             WHERE "userId"=$1 AND "orderStatus"=ANY($2) AND "orderedAt">=$3 AND "orderedAt"<=$4
             GROUP BY "wpProductId" ORDER BY qty DESC LIMIT 1
           ) t) AS "topByQty",
          (SELECT json_build_object('wpProductId', "wpProductId", 'productName', "productName", 'qty', qty, 'amount', amount)
           FROM (
             SELECT "wpProductId", MAX("productName") AS "productName", SUM(quantity)::int AS qty, SUM("lineTotal") AS amount
             FROM order_line_items
             WHERE "userId"=$1 AND "orderStatus"=ANY($2) AND "orderedAt">=$3 AND "orderedAt"<=$4
             GROUP BY "wpProductId" ORDER BY qty ASC LIMIT 1
           ) t) AS "bottomByQty",
          (SELECT json_build_object('wpProductId', "wpProductId", 'productName', "productName", 'qty', qty, 'amount', amount)
           FROM (
             SELECT "wpProductId", MAX("productName") AS "productName", SUM(quantity)::int AS qty, SUM("lineTotal") AS amount
             FROM order_line_items
             WHERE "userId"=$1 AND "orderStatus"=ANY($2) AND "orderedAt">=$3 AND "orderedAt"<=$4
             GROUP BY "wpProductId" ORDER BY amount DESC LIMIT 1
           ) t) AS "topByAmount",
          (SELECT json_build_object('wpProductId', "wpProductId", 'productName', "productName", 'qty', qty, 'amount', amount)
           FROM (
             SELECT "wpProductId", MAX("productName") AS "productName", SUM(quantity)::int AS qty, SUM("lineTotal") AS amount
             FROM order_line_items
             WHERE "userId"=$1 AND "orderStatus"=ANY($2) AND "orderedAt">=$3 AND "orderedAt"<=$4
             GROUP BY "wpProductId" ORDER BY amount ASC LIMIT 1
           ) t) AS "bottomByAmount"
        `,
        [userId, SALE_STATUSES, start, end],
      );
      return {
        from: start.toISOString(),
        to: end.toISOString(),
        sortBy,
        items: rows,
        extremes: extremes[0] || {},
      };
    });
  }

  async salesByCategory(
    userId: string,
    opts: { from?: string; to?: string; sortBy?: 'qty' | 'amount' },
  ) {
    const { start, end } = this.parseRange(opts.from, opts.to, 30);
    const sortBy = opts.sortBy === 'amount' ? 'amount' : 'qty';
    const cacheKey = `sales-cat:${userId}:${start.toISOString()}:${end.toISOString()}:${sortBy}`;
    return this.cached(cacheKey, async () => {
      const rows = await this.lineItems.query(
        `
      SELECT
        cat AS "categoryName",
        SUM(oli.quantity)::int AS qty,
        SUM(oli."lineTotal")::numeric AS amount,
        COUNT(DISTINCT oli."orderId")::int AS "orderCount"
      FROM order_line_items oli
      CROSS JOIN LATERAL UNNEST(
        CASE
          WHEN oli.categories IS NULL OR cardinality(oli.categories)=0 THEN ARRAY['بدون دسته']::text[]
          ELSE oli.categories
        END
      ) AS cat
      WHERE oli."userId" = $1
        AND oli."orderStatus" = ANY($2)
        AND oli."orderedAt" >= $3
        AND oli."orderedAt" <= $4
      GROUP BY cat
      ORDER BY ${sortBy === 'amount' ? 'amount' : 'qty'} DESC, "categoryName" ASC
      `,
        [userId, SALE_STATUSES, start, end],
      );
      const settings = await this.categorySettings.find({ where: { userId } });
      const map = new Map(
        settings.map((s) => [s.categoryName, s.repurchaseDays]),
      );
      return {
        from: start.toISOString(),
        to: end.toISOString(),
        sortBy,
        items: rows.map((r: any) => ({
          ...r,
          repurchaseDays: map.get(r.categoryName) ?? null,
        })),
      };
    });
  }

  async categoryPurchaseHeatmap(
    userId: string,
    opts: { from?: string; to?: string; membersOnly?: boolean },
  ) {
    const { start, end } = this.parseRange(opts.from, opts.to, 90);
    const membersOnly = !!opts.membersOnly;
    const cacheKey = `heatmap:${userId}:${start.toISOString()}:${end.toISOString()}:${membersOnly}`;
    return this.cached(cacheKey, async () => {
      const rows = await this.lineItems.query(
        `
      SELECT
        cat AS "categoryName",
        EXTRACT(DOW FROM (oli."orderedAt" AT TIME ZONE 'Asia/Tehran'))::int AS "dow",
        EXTRACT(HOUR FROM (oli."orderedAt" AT TIME ZONE 'Asia/Tehran'))::int AS "hour",
        SUM(oli.quantity)::int AS qty,
        SUM(oli."lineTotal")::numeric AS amount
      FROM order_line_items oli
      CROSS JOIN LATERAL UNNEST(
        CASE
          WHEN oli.categories IS NULL OR cardinality(oli.categories)=0 THEN ARRAY['بدون دسته']::text[]
          ELSE oli.categories
        END
      ) AS cat
      WHERE oli."userId" = $1
        AND oli."orderStatus" = ANY($2)
        AND oli."orderedAt" >= $3
        AND oli."orderedAt" <= $4
        AND ($5::boolean = false OR oli."isMemberOrder" = true)
      GROUP BY cat, "dow", "hour"
      ORDER BY qty DESC
      LIMIT 2000
      `,
        [userId, SALE_STATUSES, start, end, membersOnly],
      );
      const dowLabels = [
        'یکشنبه',
        'دوشنبه',
        'سه‌شنبه',
        'چهارشنبه',
        'پنجشنبه',
        'جمعه',
        'شنبه',
      ];
      return {
        from: start.toISOString(),
        to: end.toISOString(),
        membersOnly,
        timezone: 'Asia/Tehran',
        items: rows.map((r: any) => ({
          ...r,
          dayLabel: dowLabels[Number(r.dow)] || String(r.dow),
        })),
      };
    });
  }

  // ─── Loyalty reports ──────────────────────────────────────────

  async retention(userId: string, opts: { rollingDays?: number }) {
    const rollingDays = Math.max(1, Number(opts.rollingDays || 90));
    return this.cached(`retention:${userId}:${rollingDays}`, () =>
      this.retentionCompute(userId, rollingDays),
    );
  }

  private async retentionCompute(userId: string, rollingDays: number) {
    const rolling = await this.customers.query(
      `SELECT COUNT(*) FILTER (WHERE c."isMember" = true)::int AS "totalMembers", COUNT(*) FILTER ( WHERE c."isMember" = true AND c."lastOrderAt" IS NOT NULL AND c."lastOrderAt" >= NOW() - ($2 || ' days')::interval )::int AS "activeMembers" FROM customers c WHERE c."userId" = $1`,
      [userId, String(rollingDays)],
    );
    const totalMembers = Number(rolling[0]?.totalMembers || 0);
    const activeMembers = Number(rolling[0]?.activeMembers || 0);
    const cohorts = await this.customers.query(
      `
      WITH members AS (
        SELECT
          c.id,
          date_trunc('month', COALESCE(c."joinedAt", c."createdAt")) AS cohort_month
        FROM customers c
        WHERE c."userId" = $1 AND c."isMember" = true
          AND COALESCE(c."joinedAt", c."createdAt") >= NOW() - INTERVAL '12 months'
      ),
      purchases AS (
        SELECT o."customerId", date_trunc('month', o."dateCreated") AS order_month
        FROM orders o
        WHERE o."userId" = $1
          AND o.status = ANY($2)
          AND o."customerId" IS NOT NULL
      )
      SELECT
        to_char(m.cohort_month, 'YYYY-MM') AS cohort,
        COUNT(DISTINCT m.id)::int AS "cohortSize",
        COUNT(DISTINCT m.id) FILTER (
          WHERE EXISTS (
            SELECT 1 FROM purchases p
            WHERE p."customerId" = m.id
              AND p.order_month = m.cohort_month + INTERVAL '1 month'
          )
        )::int AS "retainedM1",
        COUNT(DISTINCT m.id) FILTER (
          WHERE EXISTS (
            SELECT 1 FROM purchases p
            WHERE p."customerId" = m.id
              AND p.order_month = m.cohort_month + INTERVAL '3 month'
          )
        )::int AS "retainedM3"
      FROM members m
      GROUP BY m.cohort_month
      ORDER BY m.cohort_month DESC
      LIMIT 12
      `,
      [userId, SALE_STATUSES],
    );
    return {
      rolling: {
        days: rollingDays,
        totalMembers,
        activeMembers,
        rate: totalMembers ? activeMembers / totalMembers : 0,
      },
      cohorts: cohorts.map((c: any) => ({
        ...c,
        rateM1: c.cohortSize ? c.retainedM1 / c.cohortSize : 0,
        rateM3: c.cohortSize ? c.retainedM3 / c.cohortSize : 0,
      })),
    };
  }

  async topCustomers(
    userId: string,
    opts: { metric?: 'points' | 'spent' | 'orders'; limit?: number },
  ) {
    const metric = opts.metric || 'spent';
    const limit = Math.min(Math.max(Number(opts.limit || 10), 1), 50);
    const settings = await this.getOrCreateLoyaltySettings(userId);
    const periodDays = settings.rankingPeriodDays;
    if (metric === 'points') {
      const rows = await this.customers
        .createQueryBuilder('c')
        .select([
          'c.id AS id',
          'c.firstName AS "firstName"',
          'c.lastName AS "lastName"',
          'c.phone AS phone',
          'c.totalPoints AS "totalPoints"',
          'c.usablePoints AS "usablePoints"',
          'c.loyaltyTier AS "loyaltyTier"',
          'c.totalSpent AS "totalSpent"',
          'c.orderCount AS "orderCount"',
        ])
        .where('c.userId = :userId', { userId })
        .andWhere('c.isMember = true')
        .orderBy('c.totalPoints', 'DESC')
        .limit(limit)
        .getRawMany();
      return { metric, periodDays, items: rows };
    }
    if (periodDays == null) {
      const orderCol = metric === 'orders' ? 'c.orderCount' : 'c.totalSpent';
      const rows = await this.customers
        .createQueryBuilder('c')
        .select([
          'c.id AS id',
          'c.firstName AS "firstName"',
          'c.lastName AS "lastName"',
          'c.phone AS phone',
          'c.totalPoints AS "totalPoints"',
          'c.usablePoints AS "usablePoints"',
          'c.loyaltyTier AS "loyaltyTier"',
          'c.totalSpent AS "totalSpent"',
          'c.orderCount AS "orderCount"',
        ])
        .where('c.userId = :userId', { userId })
        .andWhere('c.isMember = true')
        .orderBy(orderCol, 'DESC')
        .limit(limit)
        .getRawMany();
      return { metric, periodDays, items: rows };
    }
    const rows = await this.customers.query(
      `
      SELECT
        c.id,
        c."firstName",
        c."lastName",
        c.phone,
        c."totalPoints",
        c."usablePoints",
        c."loyaltyTier",
        COALESCE(SUM(o.total), 0)::numeric AS "totalSpent",
        COUNT(o.id)::int AS "orderCount"
      FROM customers c
      LEFT JOIN orders o
        ON o."customerId" = c.id
        AND o."userId" = $1
        AND o.status = ANY($2)
        AND o."dateCreated" >= NOW() - ($3 || ' days')::interval
      WHERE c."userId" = $1 AND c."isMember" = true
      GROUP BY c.id
      ORDER BY ${metric === 'orders' ? '"orderCount"' : '"totalSpent"'} DESC
      LIMIT $4
      `,
      [userId, SALE_STATUSES, String(periodDays), limit],
    );
    return { metric, periodDays, items: rows };
  }

  async tierBreakdown(userId: string) {
    const tiers = await this.tiers.find({
      where: { userId },
      order: { priority: 'ASC', fromPoints: 'ASC' },
    });
    const rows = await this.customers.query(
      `
      SELECT
        COALESCE(NULLIF(TRIM(c."loyaltyTier"), ''), 'بدون سطح') AS tier,
        COUNT(*)::int AS members,
        COALESCE(SUM(c."totalSpent"), 0)::numeric AS spent
      FROM customers c
      WHERE c."userId" = $1 AND c."isMember" = true
      GROUP BY 1
      ORDER BY members DESC
      `,
      [userId],
    );
    const total = rows.reduce((s: number, r: any) => s + Number(r.members), 0);
    return {
      tiers: tiers.map((t) => t.name),
      items: rows.map((r: any) => ({
        tier: r.tier,
        members: Number(r.members),
        percent: total ? Number(r.members) / total : 0,
        spent: Number(r.spent),
      })),
      totalMembers: total,
    };
  }

  async memberToBuyerConversion(
    userId: string,
    opts: { from?: string; to?: string },
  ) {
    const { start, end } = this.parseRange(opts.from, opts.to, 30);
    const rows = await this.customers.query(
      `SELECT COUNT(*)::int AS "newMembers", COUNT(*) FILTER ( WHERE EXISTS ( SELECT 1 FROM orders o WHERE o."customerId" = c.id AND o."userId" = $1 AND o.status = ANY($2) AND o."dateCreated" >= COALESCE(c."joinedAt", c."createdAt") ) )::int AS buyers FROM customers c WHERE c."userId" = $1 AND c."isMember" = true AND COALESCE(c."joinedAt", c."createdAt") >= $3 AND COALESCE(c."joinedAt", c."createdAt") <= $4`,
      [userId, SALE_STATUSES, start, end],
    );
    const newMembers = Number(rows[0]?.newMembers || 0);
    const buyers = Number(rows[0]?.buyers || 0);
    return {
      from: start.toISOString(),
      to: end.toISOString(),
      newMembers,
      buyers,
      rate: newMembers ? buyers / newMembers : 0,
    };
  }

  async birthdayMembers(userId: string, daysAhead = 7) {
    const rows = await this.customers.query(
      `SELECT c.id, c."firstName", c."lastName", c.phone, c.email, c."dateOfBirth", c."loyaltyTier", c."usablePoints", ( MAKE_DATE( EXTRACT(YEAR FROM CURRENT_DATE)::int, EXTRACT(MONTH FROM c."dateOfBirth")::int, LEAST(EXTRACT(DAY FROM c."dateOfBirth")::int, 28) ) + CASE WHEN MAKE_DATE( EXTRACT(YEAR FROM CURRENT_DATE)::int, EXTRACT(MONTH FROM c."dateOfBirth")::int, LEAST(EXTRACT(DAY FROM c."dateOfBirth")::int, 28) ) < CURRENT_DATE THEN INTERVAL '1 year' ELSE INTERVAL '0' END )::date AS "nextBirthday" FROM customers c WHERE c."userId" = $1 AND c."isMember" = true AND c."dateOfBirth" IS NOT NULL`,
      [userId],
    );
    const ahead = Math.max(1, Number(daysAhead || 7));
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const limit = new Date(today.getTime() + ahead * 86400000);
    return rows
      .map((r: any) => ({
        ...r,
        nextBirthday: r.nextBirthday,
      }))
      .filter((r: any) => {
        const d = new Date(r.nextBirthday);
        return d >= today && d <= limit;
      })
      .sort(
        (a: any, b: any) =>
          new Date(a.nextBirthday).getTime() -
          new Date(b.nextBirthday).getTime(),
      );
  }

  async churnRisk(
    userId: string,
    opts: { membersOnly?: boolean; churnDays?: number; limit?: number },
  ) {
    const settings = await this.getOrCreateLoyaltySettings(userId);
    const churnDays = Math.max(
      1,
      Number(opts.churnDays || settings.churnDays || 90),
    );
    const membersOnly = opts.membersOnly !== false;
    const limit = Math.min(Math.max(Number(opts.limit || 50), 1), 200);
    const rows = await this.customers.query(
      `
      SELECT
        c.id,
        c."firstName",
        c."lastName",
        c.phone,
        c."loyaltyTier",
        c."totalSpent",
        c."orderCount",
        c."lastOrderAt",
        EXTRACT(DAY FROM NOW() - c."lastOrderAt")::int AS "daysSinceOrder"
      FROM customers c
      WHERE c."userId" = $1
        AND ($2::boolean = false OR c."isMember" = true)
        AND (
          c."lastOrderAt" IS NULL
          OR c."lastOrderAt" < NOW() - ($3 || ' days')::interval
        )
      ORDER BY c."lastOrderAt" ASC NULLS FIRST
      LIMIT $4
      `,
      [userId, membersOnly, String(churnDays), limit],
    );
    return { churnDays, membersOnly, items: rows };
  }

  async vipTrend(userId: string) {
    const topTier = await this.tiers.findOne({
      where: { userId, isActive: true },
      order: { fromPoints: 'DESC', priority: 'DESC' },
    });
    if (!topTier) {
      return { vipTier: null, currentCount: 0, monthly: [] };
    }
    const current = await this.customers.count({
      where: { userId, isMember: true, loyaltyTier: topTier.name },
    });
    const monthly = await this.orders.query(
      `
      SELECT
        to_char(date_trunc('month', o."dateCreated"), 'YYYY-MM') AS month,
        COUNT(DISTINCT o."customerId") FILTER (
          WHERE c."loyaltyTier" = $2
        )::int AS "vipBuyers",
        COALESCE(SUM(o.total) FILTER (WHERE c."loyaltyTier" = $2), 0)::numeric AS "vipSpend"
      FROM orders o
      JOIN customers c ON c.id = o."customerId"
      WHERE o."userId" = $1
        AND o.status = ANY($3)
        AND o."dateCreated" >= NOW() - INTERVAL '12 months'
      GROUP BY 1
      ORDER BY 1 ASC
      `,
      [userId, topTier.name, SALE_STATUSES],
    );
    return {
      vipTier: topTier.name,
      currentCount: current,
      monthly,
    };
  }

  async clvReport(userId: string, opts: { limit?: number } = {}) {
    const settings = await this.getOrCreateLoyaltySettings(userId);
    const periodDays = settings.rankingPeriodDays;
    const limit = Math.min(Math.max(Number(opts.limit || 50), 1), 200);
    const rows =
      periodDays == null
        ? await this.customers.query(
            `
            SELECT
              c.id, c."firstName", c."lastName", c.phone, c."loyaltyTier",
              c."totalSpent"::numeric AS clv,
              c."orderCount"::int AS "orderCount",
              c."firstOrderAt", c."lastOrderAt"
            FROM customers c
            WHERE c."userId" = $1 AND c."isMember" = true
            ORDER BY c."totalSpent" DESC
            LIMIT $2
            `,
            [userId, limit],
          )
        : await this.customers.query(
            `
            SELECT
              c.id, c."firstName", c."lastName", c.phone, c."loyaltyTier",
              COALESCE(SUM(o.total), 0)::numeric AS clv,
              COUNT(o.id)::int AS "orderCount",
              MIN(o."dateCreated") AS "firstOrderAt",
              MAX(o."dateCreated") AS "lastOrderAt"
            FROM customers c
            LEFT JOIN orders o
              ON o."customerId" = c.id
              AND o."userId" = $1
              AND o.status = ANY($2)
              AND o."dateCreated" >= NOW() - ($3 || ' days')::interval
            WHERE c."userId" = $1 AND c."isMember" = true
            GROUP BY c.id
            ORDER BY clv DESC
            LIMIT $4
            `,
            [userId, SALE_STATUSES, String(periodDays), limit],
          );
    return { periodDays, items: rows };
  }

  async clubRevenue(userId: string, opts: { from?: string; to?: string }) {
    const { start, end } = this.parseRange(opts.from, opts.to, 30);
    return this.cached(
      `revenue:${userId}:${start.toISOString()}:${end.toISOString()}`,
      async () => {
        const rows = await this.orders.query(
          `SELECT COALESCE(SUM(o.total) FILTER ( WHERE c."isMember" = true AND o."dateCreated" >= COALESCE(c."joinedAt", c."createdAt") ), 0)::numeric AS "memberRevenue", COALESCE(SUM(o.total) FILTER ( WHERE c."isMember" IS DISTINCT FROM true OR c.id IS NULL OR o."dateCreated" < COALESCE(c."joinedAt", c."createdAt") ), 0)::numeric AS "nonMemberRevenue", COUNT(o.id) FILTER ( WHERE c."isMember" = true AND o."dateCreated" >= COALESCE(c."joinedAt", c."createdAt") )::int AS "memberOrders", COUNT(o.id) FILTER ( WHERE c."isMember" IS DISTINCT FROM true OR c.id IS NULL OR o."dateCreated" < COALESCE(c."joinedAt", c."createdAt") )::int AS "nonMemberOrders" FROM orders o LEFT JOIN customers c ON c.id = o."customerId" WHERE o."userId" = $1 AND o.status = ANY($2) AND o."dateCreated" >= $3 AND o."dateCreated" <= $4`,
          [userId, SALE_STATUSES, start, end],
        );
        const r = rows[0] || {};
        const memberRevenue = Number(r.memberRevenue || 0);
        const nonMemberRevenue = Number(r.nonMemberRevenue || 0);
        return {
          from: start.toISOString(),
          to: end.toISOString(),
          memberRevenue,
          nonMemberRevenue,
          memberOrders: Number(r.memberOrders || 0),
          nonMemberOrders: Number(r.nonMemberOrders || 0),
          memberShare:
            memberRevenue + nonMemberRevenue
              ? memberRevenue / (memberRevenue + nonMemberRevenue)
              : 0,
        };
      },
    );
  }

  /** One-shot loyalty tab payload — reduces N parallel panel calls to 1 */
  async loyaltyBundle(
    userId: string,
    opts: { from?: string; to?: string; rollingDays?: number } = {},
  ) {
    const { start, end } = this.parseRange(opts.from, opts.to, 30);
    const rollingDays = Math.max(1, Number(opts.rollingDays || 90));
    const cacheKey = `loyalty-bundle:${userId}:${start.toISOString()}:${end.toISOString()}:${rollingDays}`;
    return this.cached(cacheKey, async () => {
      const [
        retention,
        topPoints,
        topSpent,
        topOrders,
        tiers,
        conversion,
        churn,
        vip,
        clv,
        revenue,
      ] = await Promise.all([
        this.retention(userId, { rollingDays }),
        this.topCustomers(userId, { metric: 'points', limit: 10 }),
        this.topCustomers(userId, { metric: 'spent', limit: 10 }),
        this.topCustomers(userId, { metric: 'orders', limit: 10 }),
        this.tierBreakdown(userId),
        this.memberToBuyerConversion(userId, {
          from: start.toISOString(),
          to: end.toISOString(),
        }),
        this.churnRisk(userId, { membersOnly: true, limit: 50 }),
        this.vipTrend(userId),
        this.clvReport(userId, { limit: 50 }),
        this.clubRevenue(userId, {
          from: start.toISOString(),
          to: end.toISOString(),
        }),
      ]);
      return {
        retention,
        topPoints,
        topSpent,
        topOrders,
        tiers,
        conversion,
        churn,
        vip,
        clv,
        revenue,
      };
    });
  }

  async salesSummary(
    userId: string,
    opts: { from?: string; to?: string; prevFrom?: string; prevTo?: string },
  ) {
    const { start, end } = this.parseRange(opts.from, opts.to, 30);
    const cacheKey = `sales-summary:${userId}:${start.toISOString()}:${end.toISOString()}`;
    return this.cached(cacheKey, () =>
      this.salesSummaryCompute(userId, opts, start, end),
    );
  }

  private async salesSummaryCompute(
    userId: string,
    opts: { from?: string; to?: string; prevFrom?: string; prevTo?: string },
    start: Date,
    end: Date,
  ) {
    const spanMs = end.getTime() - start.getTime();
    const prevEnd = opts.prevTo
      ? new Date(opts.prevTo)
      : new Date(start.getTime() - 1);
    const prevStart = opts.prevFrom
      ? new Date(opts.prevFrom)
      : new Date(prevEnd.getTime() - spanMs);
    const [current, previous, statusRows, topProducts] = await Promise.all([
      this.orders.query(
        `
        SELECT
          COALESCE(SUM(o.total),0)::numeric AS revenue,
          COUNT(*)::int AS orders,
          COUNT(*) FILTER (WHERE o.status = 'cancelled')::int AS cancelled,
          COUNT(*) FILTER (WHERE o.status = 'refunded')::int AS refunded
        FROM orders o
        WHERE o."userId"=$1 AND o."dateCreated">=$2 AND o."dateCreated"<=$3
          AND o.status = ANY($4)
        `,
        [userId, start, end, SALE_STATUSES],
      ),
      this.orders.query(
        `
        SELECT COALESCE(SUM(o.total),0)::numeric AS revenue, COUNT(*)::int AS orders
        FROM orders o
        WHERE o."userId"=$1 AND o."dateCreated">=$2 AND o."dateCreated"<=$3
          AND o.status = ANY($4)
        `,
        [userId, prevStart, prevEnd, SALE_STATUSES],
      ),
      this.orders.query(
        `
        SELECT o.status::text AS status, COUNT(*)::int AS cnt
        FROM orders o
        WHERE o."userId"=$1 AND o."dateCreated">=$2 AND o."dateCreated"<=$3
        GROUP BY o.status
        `,
        [userId, start, end],
      ),
      this.lineItems.query(
        `
        SELECT
          oli."wpProductId" AS id,
          MAX(p.name) AS name,
          SUM(oli."lineTotal")::numeric AS sales
        FROM order_line_items oli
        INNER JOIN products p
          ON p."userId" = oli."userId"
          AND p."wpProductId" = oli."wpProductId"
        WHERE oli."userId"=$1
          AND oli."orderStatus" = ANY($2)
          AND oli."orderedAt">=$3 AND oli."orderedAt"<=$4
        GROUP BY oli."wpProductId"
        ORDER BY sales DESC
        LIMIT 5
        `,
        [userId, SALE_STATUSES, start, end],
      ),
    ]);
    const revenue = Number(current[0]?.revenue || 0);
    const ordersCount = Number(current[0]?.orders || 0);
    const prevRevenue = Number(previous[0]?.revenue || 0);
    const growthRate =
      prevRevenue > 0 ? ((revenue - prevRevenue) / prevRevenue) * 100 : 0;
    const allInPeriod = statusRows.reduce(
      (s: number, r: any) => s + Number(r.cnt || 0),
      0,
    );
    const statusMap: Record<string, number> = {};
    for (const r of statusRows) statusMap[r.status] = Number(r.cnt || 0);
    const cancelled = Number(statusMap.cancelled || 0);
    const cancelRate = allInPeriod ? (cancelled / allInPeriod) * 100 : 0;
    const totalTop = topProducts.reduce(
      (s: number, p: any) => s + Number(p.sales || 0),
      0,
    );
    return {
      from: start.toISOString(),
      to: end.toISOString(),
      kpi: {
        totalSales: revenue,
        ordersCount,
        averageOrderValue: ordersCount ? revenue / ordersCount : 0,
        growthRate: Math.round(growthRate * 10) / 10,
        growthPositive: growthRate >= 0,
        cancelRate: Math.round(cancelRate * 10) / 10,
      },
      orderStatus: {
        processing:
          (statusMap['processing'] || 0) + (statusMap['on-hold'] || 0),
        shipped: statusMap['completed'] || 0,
        cancelled: statusMap['cancelled'] || 0,
        returned: statusMap['refunded'] || 0,
      },
      topProducts: topProducts.map((p: any) => ({
        id: String(p.id || ''),
        name: p.name || '—',
        sales: Number(p.sales || 0),
        percentage: totalTop
          ? Math.round((Number(p.sales) / totalTop) * 100)
          : 0,
      })),
    };
  }

  async campaignsOverview(userId: string) {
    return this.cached(`campaigns-overview:${userId}`, () =>
      this.campaignsOverviewCompute(userId),
    );
  }

  private async campaignsOverviewCompute(userId: string) {
    const campaigns = await this.campaigns.find({
      where: { userId },
      order: { startAt: 'DESC' },
      take: 200,
    });
    const now = Date.now();
    let active = 0;
    let finished = 0;
    let running = 0;
    let highROI = 0;
    let totalOrders = 0;
    let totalRevenue = 0;
    const monthlyMap = new Map<
      string,
      { orders: number; revenue: number; customers: number }
    >();
    const grantRows = await this.campaignGrants
      .createQueryBuilder('grant')
      .select('grant.campaignId', 'campaignId')
      .addSelect('COUNT(*)', 'grantCount')
      .addSelect('COUNT(DISTINCT grant.customerExternalId)', 'customers')
      .addSelect('COALESCE(SUM(grant.points), 0)', 'points')
      .addSelect('COALESCE(SUM(grant.amount), 0)', 'amount')
      .where('grant.userId = :userId', { userId })
      .groupBy('grant.campaignId')
      .getRawMany<{
        campaignId: string;
        grantCount: string;
        customers: string;
        points: string;
        amount: string;
      }>();
    const grantsByCampaign = new Map(
      grantRows.map((row) => [row.campaignId, row]),
    );

    for (const c of campaigns) {
      const start = new Date(c.startAt).getTime();
      const end = new Date(c.endAt).getTime();
      if (
        c.status === 'active' ||
        (start <= now && end >= now && c.status !== 'ended')
      ) {
        active++;
        running++;
      }
      if (c.status === 'ended' || end < now) finished++;
      const stats = { ...(c.stats || {}) };
      const grants = grantsByCampaign.get(c.id);
      if (grants) {
        stats.grantCount = Number(grants.grantCount || 0);
        stats.uniqueCustomers = Number(grants.customers || 0);
        stats.pointsGranted = Number(grants.points || 0);
        stats.rewardAmount = Number(grants.amount || 0);
      }
      const orders = Number(stats.orderCount || 0);
      const revenue = Number(stats.revenue || 0);
      totalOrders += orders;
      totalRevenue += revenue;
      if (revenue > 0 && orders > 0) highROI++;
      const month = new Date(c.startAt).toISOString().slice(0, 7);
      const bucket = monthlyMap.get(month) || {
        orders: 0,
        revenue: 0,
        customers: 0,
      };
      bucket.orders += orders;
      bucket.revenue += revenue;
      bucket.customers += Number(
        stats.uniqueCustomers || stats.memberCustomers || 0,
      );
      monthlyMap.set(month, bucket);
    }
    const months = [...monthlyMap.keys()].sort();
    const series = {
      sales: months.map((m) => ({
        label: m,
        value: monthlyMap.get(m)!.revenue,
      })),
      customer: months.map((m) => ({
        label: m,
        value: monthlyMap.get(m)!.customers,
      })),
      profit: months.map((m) => ({
        label: m,
        value: monthlyMap.get(m)!.revenue,
      })),
      inventory: months.map((m) => ({
        label: m,
        value: monthlyMap.get(m)!.orders,
      })),
    };
    return {
      top: { active, finished, running, highROI },
      stats: {
        ordersCount: totalOrders,
        totalAmount: totalRevenue,
        ordersPercent: campaigns.length
          ? Math.min(100, (totalOrders / Math.max(campaigns.length, 1)) * 10)
          : 0,
        amountPercent: campaigns.length
          ? Math.min(100, totalRevenue > 0 ? 70 : 0)
          : 0,
      },
      series,
      campaigns: campaigns.map((c) => {
        const grant = grantsByCampaign.get(c.id);
        return this.mapCampaignRow({
          ...c,
          stats: grant
            ? {
                ...(c.stats || {}),
                grantCount: Number(grant.grantCount || 0),
                uniqueCustomers: Number(grant.customers || 0),
                pointsGranted: Number(grant.points || 0),
                rewardAmount: Number(grant.amount || 0),
              }
            : c.stats,
        });
      }),
    };
  }

  /**
   * ✅ اصلاح شده: استخراج کامل فیلدها از metadata برای نمایش در پنل
   */
  mapCampaignRow(c: Campaign) {
    const typeMap: Record<string, string> = {
      festival: 'تخفیف',
      birthday: 'هدیه',
      promotion: 'پروموشن',
      custom: 'چالش',
    };

    const kindLabelMap: Record<string, string> = {
      welcome: 'خوش‌آمدگویی',
      winback: 'بازگشت مشتری',
      birthday: 'تولد',
      abandoned_cart: 'سبد رهاشده',
      referral: 'دعوت دوستان',
      profile_completion: 'تکمیل پروفایل',
    };

    const statusMap: Record<string, string> = {
      draft: 'پیش‌نویس',
      active: 'فعال',
      paused: 'غیرفعال',
      ended: 'پایان‌یافته',
    };

    const stats = c.stats || {};
    const meta = c.metadata || {};
    const kind = String(meta.campaignKind || c.type || 'custom');
    const kindLabel =
      (meta.campaignKindLabel as string) || kindLabelMap[kind] || undefined;
    const form = (meta.campaignForm as Record<string, any>) || {};
    const rewardType = form.rewardType || '';
    const rewardAmount = form.rewardAmount || '';

    const now = Date.now();
    const startAtMs = new Date(c.startAt).getTime();
    const endAtMs = new Date(c.endAt).getTime();
    const scheduleStatus =
      c.status === 'ended'
        ? 'ended'
        : endAtMs < now
          ? 'expired'
          : startAtMs > now
            ? 'scheduled'
            : 'running';

    const scheduleStatusLabelMap: Record<string, string> = {
      scheduled: 'زمان‌بندی‌شده',
      running: 'در بازه اجرا',
      expired: 'منقضی‌شده',
      ended: 'پایان‌یافته',
    };

    return {
      id: c.id,
      name: c.title,
      title: c.title,
      subtitle: (meta.subtitle as string) || c.description || '',
      href:
        c.type === 'promotion'
          ? `/sales-marketing/promotions/${c.id}`
          : `/campaigns/${c.id}`,
      type: kindLabel || typeMap[c.type] || 'تخفیف',
      kind,
      kindLabel: kindLabel || kindLabelMap[kind] || kind,
      form,
      rewardType,
      rewardAmount,
      status: statusMap[c.status] || 'فعال',
      statusLabel: statusMap[c.status] || 'فعال',
      activationStatus: c.status === 'active' ? 'active' : 'inactive',
      isEnabled: c.status === 'active',
      scheduleStatus,
      scheduleStatusLabel: scheduleStatusLabelMap[scheduleStatus],
      startAt: c.startAt,
      endAt: c.endAt,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      participantsTotal: Number(
        stats.uniqueCustomers || stats.memberCustomers || 0,
      ),
      participantsToday: 0,
      conversionRate: Number(stats.conversionRate || 0),
      totalPurchases: Number(stats.orderCount || 0),
      totalDiscounts: Number(stats.totalDiscounts || 0),
      totalDiscountAmount: Number(stats.totalDiscountAmount || 0),
      amountPerUser: Number(stats.avgOrderValue || 0),
      description: c.description || '',
      benefits: Array.isArray(meta.benefits) ? meta.benefits : [],
      howToEarnSteps: Array.isArray(meta.howToEarnSteps)
        ? meta.howToEarnSteps
        : [],
      conditions: Array.isArray(meta.conditions) ? meta.conditions : [],
      products: Array.isArray(meta.products) ? meta.products : [],
      categories: Array.isArray(meta.categories) ? meta.categories : [],
      termsLink: (meta.link as string) || undefined,
      rawType: c.type,
      rawStatus: c.status,
      occasionId: c.occasionId,
      metadata: meta,
      stats,
      revenue: Number(stats.revenue || 0),
      newMembers: Number(stats.newMembers || 0),
      memberRevenue: Number(stats.memberRevenue || 0),
    };
  }

  // ─── Cross-sell ───────────────────────────────────────────────

  async crossSell(
    userId: string,
    opts: { minSupport?: number; limit?: number; productId?: number },
  ) {
    const minSupport = Math.max(1, Number(opts.minSupport || 3));
    const limit = Math.min(Math.max(Number(opts.limit || 50), 1), 200);
    const cacheKey = `cross:${userId}:${minSupport}:${limit}:${opts.productId || 0}`;
    return this.cached(cacheKey, () =>
      this.crossSellCompute(userId, {
        minSupport,
        limit,
        productId: opts.productId,
      }),
    );
  }

  private async crossSellCompute(
    userId: string,
    opts: { minSupport: number; limit: number; productId?: number },
  ) {
    const { minSupport, limit } = opts;
    const rows = await this.lineItems.query(
      `
      WITH pairs AS (
        SELECT
          LEAST(a."wpProductId", b."wpProductId") AS p1,
          GREATEST(a."wpProductId", b."wpProductId") AS p2,
          COUNT(DISTINCT a."orderId")::int AS support,
          MAX(a."productName") FILTER (WHERE a."wpProductId" = LEAST(a."wpProductId", b."wpProductId")) AS "name1",
          MAX(b."productName") FILTER (WHERE b."wpProductId" = GREATEST(a."wpProductId", b."wpProductId")) AS "name2"
        FROM order_line_items a
        JOIN order_line_items b
          ON a."orderId" = b."orderId"
          AND a."userId" = b."userId"
          AND a."wpProductId" < b."wpProductId"
        WHERE a."userId" = $1
          AND a."orderStatus" = ANY($2)
          AND a."wpProductId" IS NOT NULL
          AND b."wpProductId" IS NOT NULL
          AND ($4::int IS NULL OR a."wpProductId" = $4 OR b."wpProductId" = $4)
        GROUP BY 1, 2
        HAVING COUNT(DISTINCT a."orderId") >= $3
      )
      SELECT * FROM pairs
      ORDER BY support DESC
      LIMIT $5
      `,
      [
        userId,
        SALE_STATUSES,
        minSupport,
        opts.productId ? Number(opts.productId) : null,
        limit,
      ],
    );
    return { minSupport, items: rows };
  }

  // ─── Online sessions ──────────────────────────────────────────

  async ingestSessions(
    userId: string,
    payload: {
      visitorKey: string;
      customerId?: string | null;
      isMember?: boolean;
      durationSeconds?: number;
      pageViews?: number;
      startedAt?: string;
      lastSeenAt?: string;
      metadata?: Record<string, any>;
    }[],
  ) {
    if (!Array.isArray(payload) || !payload.length) {
      return { accepted: 0 };
    }
    const uuidRe =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const now = new Date();
    let accepted = 0;
    for (const row of payload.slice(0, 200)) {
      if (!row.visitorKey) continue;
      const lastSeenAt = row.lastSeenAt ? new Date(row.lastSeenAt) : now;
      const startedAt = row.startedAt ? new Date(row.startedAt) : lastSeenAt;
      const customerId =
        row.customerId && uuidRe.test(String(row.customerId))
          ? String(row.customerId)
          : null;
      const existing = await this.sessions.findOne({
        where: { userId, visitorKey: row.visitorKey },
        order: { lastSeenAt: 'DESC' },
      });
      if (
        existing &&
        now.getTime() - new Date(existing.lastSeenAt).getTime() < 30 * 60_000
      ) {
        existing.lastSeenAt = lastSeenAt;
        existing.durationSeconds += Math.max(
          0,
          Number(row.durationSeconds || 0),
        );
        existing.pageViews += Math.max(0, Number(row.pageViews || 1));
        if (customerId) existing.customerId = customerId;
        if (row.isMember) existing.isMember = true;
        await this.sessions.save(existing);
      } else {
        await this.sessions.save(
          this.sessions.create({
            userId,
            visitorKey: row.visitorKey,
            customerId,
            isMember: !!row.isMember,
            startedAt,
            lastSeenAt,
            durationSeconds: Math.max(0, Number(row.durationSeconds || 0)),
            pageViews: Math.max(1, Number(row.pageViews || 1)),
            metadata: row.metadata || null,
          }),
        );
      }
      accepted++;
    }
    return { accepted };
  }

  async visitsPurchasesTrends(userId: string) {
    return this.cached(`visits-purchases-trends:${userId}`, () =>
      this.visitsPurchasesTrendsCompute(userId),
    );
  }

  private async visitsPurchasesTrendsCompute(userId: string) {
    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    start.setMonth(start.getMonth() - 11);
    const [perfRows, visitRows, purchaseRows] = await Promise.all([
      this.orders.query(
        `
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE o.status = ANY($2))::int AS successful
        FROM orders o
        WHERE o."userId" = $1
        `,
        [userId, SALE_STATUSES],
      ),
      this.sessions.query(
        `
        SELECT
          to_char(
            date_trunc('month', s."lastSeenAt" AT TIME ZONE 'Asia/Tehran'),
            'YYYY-MM'
          ) AS month,
          COALESCE(SUM(s."pageViews"), 0)::int AS visits,
          COUNT(DISTINCT s."visitorKey")::int AS visitors
        FROM site_sessions s
        WHERE s."userId" = $1
          AND s."lastSeenAt" >= $2
        GROUP BY 1
        ORDER BY 1
        `,
        [userId, start],
      ),
      this.orders.query(
        `
        SELECT
          to_char(
            date_trunc('month', o."dateCreated" AT TIME ZONE 'Asia/Tehran'),
            'YYYY-MM'
          ) AS month,
          COUNT(*)::int AS purchases
        FROM orders o
        WHERE o."userId" = $1
          AND o.status = ANY($2)
          AND o."dateCreated" >= $3
        GROUP BY 1
        ORDER BY 1
        `,
        [userId, SALE_STATUSES, start],
      ),
    ]);
    const total = Number(perfRows[0]?.total || 0);
    const successful = Number(perfRows[0]?.successful || 0);
    const salesPerformance = {
      value: total > 0 ? Math.round((successful / total) * 100) : 0,
      successful,
      total,
      formula:
        '(completed+processing)/totalOrders*100 — bands: 0-20 ضعیف, 20-40 متوسط, 40-60 خوب, 60-80 خیلی خوب, 80-100 عالی',
    };
    const visitMap = new Map<string, { visits: number; visitors: number }>();
    for (const r of visitRows) {
      visitMap.set(r.month, {
        visits: Number(r.visits || 0),
        visitors: Number(r.visitors || 0),
      });
    }
    const purchaseMap = new Map<string, number>();
    for (const r of purchaseRows) {
      purchaseMap.set(r.month, Number(r.purchases || 0));
    }
    const faMonth = new Intl.DateTimeFormat('fa-IR', { month: 'long' });
    const series: Array<{
      month: string;
      monthLabel: string;
      visits: number;
      visitors: number;
      purchases: number;
    }> = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date(start);
      d.setMonth(start.getMonth() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const v = visitMap.get(key) || { visits: 0, visitors: 0 };
      series.push({
        month: key,
        monthLabel: faMonth.format(d),
        visits: v.visits,
        visitors: v.visitors,
        purchases: purchaseMap.get(key) || 0,
      });
    }
    const totalPurchases = series.reduce((s, r) => s + r.purchases, 0);
    const totalVisits = series.reduce((s, r) => s + r.visits, 0);
    const thisMonth = series[11]?.purchases || 0;
    const lastMonth = series[10]?.purchases || 0;
    const purchasesGrowth =
      lastMonth > 0
        ? ((thisMonth - lastMonth) / lastMonth) * 100
        : thisMonth > 0
          ? 100
          : 0;
    return {
      salesPerformance,
      series,
      totals: {
        visits: totalVisits,
        purchases: totalPurchases,
        purchasesGrowth: Math.round(purchasesGrowth * 10) / 10,
      },
    };
  }

  async onlineReport(userId: string, opts: { from?: string; to?: string }) {
    const { start, end } = this.parseRange(opts.from, opts.to, 30);
    return this.cached(
      `online:${userId}:${start.toISOString()}:${end.toISOString()}`,
      () => this.onlineReportCompute(userId, start, end),
    );
  }

  private async onlineReportCompute(userId: string, start: Date, end: Date) {
    const summary = await this.sessions.query(
      `SELECT COUNT(*)::int AS sessions, COUNT(DISTINCT "visitorKey")::int AS visitors, COALESCE(AVG("durationSeconds"), 0)::numeric AS "avgDurationSeconds", COALESCE(SUM("durationSeconds"), 0)::numeric AS "totalDurationSeconds", COALESCE(SUM("pageViews"), 0)::int AS "pageViews", COUNT(*) FILTER (WHERE "isMember")::int AS "memberSessions" FROM site_sessions WHERE "userId" = $1 AND "lastSeenAt" >= $2 AND "lastSeenAt" <= $3`,
      [userId, start, end],
    );
    const byDow = await this.sessions.query(
      `
      SELECT
        EXTRACT(DOW FROM ("lastSeenAt" AT TIME ZONE 'Asia/Tehran'))::int AS dow,
        COUNT(*)::int AS sessions,
        COALESCE(SUM("durationSeconds"), 0)::numeric AS duration
      FROM site_sessions
      WHERE "userId" = $1 AND "lastSeenAt" >= $2 AND "lastSeenAt" <= $3
      GROUP BY 1 ORDER BY 1
      `,
      [userId, start, end],
    );
    const byHour = await this.sessions.query(
      `
      SELECT
        EXTRACT(HOUR FROM ("lastSeenAt" AT TIME ZONE 'Asia/Tehran'))::int AS hour,
        COUNT(*)::int AS sessions,
        COALESCE(SUM("durationSeconds"), 0)::numeric AS duration
      FROM site_sessions
      WHERE "userId" = $1 AND "lastSeenAt" >= $2 AND "lastSeenAt" <= $3
      GROUP BY 1 ORDER BY 1
      `,
      [userId, start, end],
    );
    return {
      from: start.toISOString(),
      to: end.toISOString(),
      summary: summary[0] || {},
      byDow,
      byHour,
    };
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async purgeOldSessions() {
    await this.sessions
      .createQueryBuilder()
      .delete()
      .where(`"lastSeenAt" < NOW() - INTERVAL '30 days'`)
      .execute();
  }

  // ─── Abandoned carts ──────────────────────────────────────────

  async upsertAbandonedCarts(
    userId: string,
    carts: Array<{
      wpCartKey?: string;
      wpOrderId?: number;
      customerId?: string;
      customerEmail?: string;
      customerPhone?: string;
      isMember?: boolean;
      items?: any[];
      cartTotal?: number;
      abandonedAt?: string;
      source?: string;
      recoveredAt?: string | null;
    }>,
  ) {
    let accepted = 0;
    for (const cart of (carts || []).slice(0, 200)) {
      const key =
        cart.wpCartKey || (cart.wpOrderId ? `order:${cart.wpOrderId}` : null);
      if (!key) continue;
      let row = cart.wpCartKey
        ? await this.abandonedCarts.findOne({
            where: { userId, wpCartKey: cart.wpCartKey },
          })
        : null;
      if (!row && cart.wpOrderId) {
        row = await this.abandonedCarts.findOne({
          where: { userId, wpOrderId: cart.wpOrderId },
        });
      }
      const items = Array.isArray(cart.items) ? cart.items : [];
      const payload: Partial<AbandonedCart> = {
        userId,
        wpCartKey: cart.wpCartKey || key,
        wpOrderId: cart.wpOrderId || null,
        customerId: cart.customerId || null,
        customerEmail: cart.customerEmail || null,
        customerPhone: cart.customerPhone || null,
        isMember: !!cart.isMember,
        items,
        itemCount: items.reduce((s, i) => s + Number(i?.quantity || 1), 0),
        cartTotal: Number(cart.cartTotal || 0),
        source: cart.source || 'plugin',
        abandonedAt: cart.abandonedAt ? new Date(cart.abandonedAt) : new Date(),
        recoveredAt: cart.recoveredAt ? new Date(cart.recoveredAt) : null,
      };
      if (row) {
        Object.assign(row, payload);
        await this.abandonedCarts.save(row);
      } else {
        await this.abandonedCarts.save(this.abandonedCarts.create(payload));
      }
      accepted++;
    }
    return { accepted };
  }

  async syncAbandonedFromOrders(userId: string) {
    const cutoff = new Date(Date.now() - 24 * 3600_000);
    const drafts = await this.orders
      .createQueryBuilder('o')
      .leftJoin(Customer, 'c', 'c.id = o.customerId')
      .select([
        'o.id AS id',
        'o.wpOrderId AS "wpOrderId"',
        'o.customerId AS "customerId"',
        'o.items AS items',
        'o.total AS total',
        'o.dateCreated AS "dateCreated"',
        'o.status AS status',
        'c.isMember AS "isMember"',
        'c.email AS email',
        'c.phone AS phone',
      ])
      .where('o.userId = :userId', { userId })
      .andWhere('o.status IN (:...statuses)', {
        statuses: [
          OrderStatus.PENDING,
          OrderStatus.CHECKOUT_DRAFT,
          OrderStatus.ON_HOLD,
          OrderStatus.FAILED,
        ],
      })
      .andWhere('o.dateCreated <= :cutoff', { cutoff })
      .getRawMany();
    await this.upsertAbandonedCarts(
      userId,
      drafts.map((d) => ({
        wpOrderId: Number(d.wpOrderId),
        customerId: d.customerId,
        customerEmail: d.email,
        customerPhone: d.phone,
        isMember: !!d.isMember,
        items: d.items || [],
        cartTotal: Number(d.total || 0),
        abandonedAt: d.dateCreated,
        source: 'checkout-draft',
      })),
    );
    return { synced: drafts.length };
  }

  async abandonedCartsReport(
    userId: string,
    opts: { from?: string; to?: string; limit?: number },
  ) {
    await this.syncAbandonedFromOrders(userId);
    const { start, end } = this.parseRange(opts.from, opts.to, 30);
    const limit = Math.min(Math.max(Number(opts.limit || 50), 1), 200);
    const [summary, items] = await Promise.all([
      this.abandonedCarts.query(
        `
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE "recoveredAt" IS NULL)::int AS open,
          COALESCE(SUM("cartTotal") FILTER (WHERE "recoveredAt" IS NULL), 0)::numeric AS "openValue"
        FROM abandoned_carts
        WHERE "userId"=$1 AND "abandonedAt">=$2 AND "abandonedAt"<=$3
        `,
        [userId, start, end],
      ),
      this.abandonedCarts.find({
        where: { userId },
        order: { abandonedAt: 'DESC' },
        take: limit,
      }),
    ]);
    return {
      from: start.toISOString(),
      to: end.toISOString(),
      summary: summary[0] || {},
      items,
    };
  }

  // ─── Occasions & campaigns ────────────────────────────────────

  async listOccasions(userId: string, month?: number) {
    const qb = this.occasions
      .createQueryBuilder('o')
      .where('(o.userId IS NULL AND o.isSystem = true) OR o.userId = :userId', {
        userId,
      })
      .andWhere('o.isActive = true');
    if (month) qb.andWhere('o.month = :month', { month });
    return qb.orderBy('o.month', 'ASC').addOrderBy('o.day', 'ASC').getMany();
  }

  async createOccasion(
    userId: string,
    body: {
      title: string;
      month: number;
      day: number;
      description?: string;
      metadata?: Record<string, any>;
    },
  ) {
    if (!body.title?.trim()) throw new BadRequestException('عنوان الزامی است');
    const month = Number(body.month);
    const day = Number(body.day);
    const maxDay = month <= 6 ? 31 : month <= 11 ? 30 : 30;
    if (
      !Number.isInteger(month) ||
      !Number.isInteger(day) ||
      month < 1 ||
      month > 12 ||
      day < 1 ||
      day > maxDay
    ) {
      throw new BadRequestException('تاریخ مناسبت نامعتبر است');
    }
    return this.occasions.save(
      this.occasions.create({
        userId,
        title: body.title.trim(),
        description: body.description || null,
        month,
        day,
        isSystem: false,
        isActive: true,
        metadata: body.metadata || null,
      }),
    );
  }

  async updateOccasion(
    userId: string,
    id: string,
    body: {
      title?: string;
      month?: number;
      day?: number;
      description?: string;
      metadata?: Record<string, any>;
      isActive?: boolean;
    },
  ) {
    const occasion = await this.occasions.findOne({
      where: { id, userId, isSystem: false },
    });
    if (!occasion) throw new NotFoundException('مناسبت یافت نشد');
    if (body.title !== undefined) {
      if (!body.title.trim()) throw new BadRequestException('عنوان الزامی است');
      occasion.title = body.title.trim();
    }
    const month =
      body.month === undefined ? occasion.month : Number(body.month);
    const day = body.day === undefined ? occasion.day : Number(body.day);
    const maxDay = month <= 6 ? 31 : month <= 11 ? 30 : 30;
    if (
      !Number.isInteger(month) ||
      !Number.isInteger(day) ||
      month < 1 ||
      month > 12 ||
      day < 1 ||
      day > maxDay
    )
      throw new BadRequestException('تاریخ مناسبت نامعتبر است');
    occasion.month = month;
    occasion.day = day;
    if (body.description !== undefined)
      occasion.description = body.description || null;
    if (body.metadata !== undefined) occasion.metadata = body.metadata;
    if (body.isActive !== undefined) occasion.isActive = !!body.isActive;
    return this.occasions.save(occasion);
  }

  async deleteOccasion(userId: string, id: string) {
    const occasion = await this.occasions.findOne({
      where: { id, userId, isSystem: false },
    });
    if (!occasion) throw new NotFoundException('مناسبت یافت نشد');
    occasion.isActive = false;
    await this.occasions.save(occasion);
    return { success: true, id };
  }

  async listCampaigns(userId: string) {
    const rows = await this.campaigns.find({
      where: { userId },
      order: { startAt: 'DESC' },
      take: 200,
    });
    return rows.map((c) => this.mapCampaignRow(c));
  }

  /** Active campaigns payload for WordPress plugin (execution + rewards). */
  async listActiveCampaignsForPlugin(userId: string) {
    const now = new Date();
    const rows = await this.campaigns.find({
      where: { userId, status: 'active' },
      order: { updatedAt: 'DESC' },
      take: 100,
    });
    const active = rows.filter((c) => {
      const start = c.startAt ? new Date(c.startAt).getTime() : 0;
      const end = c.endAt
        ? new Date(c.endAt).getTime()
        : Number.MAX_SAFE_INTEGER;
      return start <= now.getTime() && end >= now.getTime();
    });
    return {
      success: true,
      syncedAt: now.toISOString(),
      campaigns: active.map((c) => {
        const meta = c.metadata || {};
        const form = (meta.campaignForm as Record<string, any>) || {};
        const kind = String(meta.campaignKind || c.type || 'custom');
        return {
          id: c.id,
          title: c.title,
          kind,
          type: c.type,
          status: c.status,
          startAt: c.startAt,
          endAt: c.endAt,
          description: c.description,
          form,
          metadata: {
            campaignKind: kind,
            campaignKindLabel: meta.campaignKindLabel || null,
            subtitle: meta.subtitle || null,
          },
        };
      }),
    };
  }

  /** Idempotently persist reward events that were executed by a connected store. */
  async ingestCampaignGrants(userId: string, rawGrants: any[]) {
    const acceptedKeys: string[] = [];
    const grants = Array.isArray(rawGrants) ? rawGrants.slice(0, 200) : [];

    for (const raw of grants) {
      const campaignId = String(raw?.campaign_id || '');
      const grantKey = String(raw?.grant_key || '');
      if (
        !/^[0-9a-f-]{36}$/i.test(campaignId) ||
        !grantKey ||
        grantKey.length > 191
      ) {
        continue;
      }
      const grantedAt = raw?.created_at ? new Date(raw.created_at) : new Date();
      if (!Number.isFinite(grantedAt.getTime())) continue;

      // Do not accept rewards for another tenant or a deleted campaign.
      const campaign = await this.campaigns.findOne({
        where: { id: campaignId, userId },
        select: { id: true },
      });
      if (!campaign) continue;

      await this.campaignGrants.upsert(
        {
          userId,
          campaignId,
          grantKey,
          campaignKind: String(raw?.campaign_kind || '').slice(0, 50),
          rewardType: String(raw?.reward_type || '').slice(0, 50),
          rewardValue: String(raw?.reward_value || '').slice(0, 100),
          points: Math.max(0, Math.trunc(Number(raw?.points) || 0)),
          amount: Math.max(0, Number(raw?.amount) || 0),
          couponCode: raw?.coupon_code
            ? String(raw.coupon_code).slice(0, 64)
            : null,
          customerExternalId: raw?.customer_id
            ? String(raw.customer_id).slice(0, 64)
            : null,
          grantedAt,
        },
        ['userId', 'grantKey'],
      );
      acceptedKeys.push(grantKey);
    }

    if (acceptedKeys.length) this.clearCampaignCache(userId);
    return { success: true, acceptedKeys, accepted: acceptedKeys.length };
  }

  async getCampaign(userId: string, id: string) {
    const c = await this.campaigns.findOne({ where: { id, userId } });
    if (!c) throw new NotFoundException('کمپین یافت نشد');
    let stats = c.stats || {};
    if (!stats.orderCount && !stats.revenue) {
      try {
        const eff = await this.campaignEffectiveness(userId, id);
        stats = eff.stats || {};
      } catch {
        /* keep empty */
      }
    }
    return { ...this.mapCampaignRow({ ...c, stats }), stats };
  }

  private parseCampaignDates(startAtRaw: string, endAtRaw: string) {
    const startAt = new Date(startAtRaw);
    const endAt = new Date(endAtRaw);
    if (
      !Number.isFinite(startAt.getTime()) ||
      !Number.isFinite(endAt.getTime())
    ) {
      throw new BadRequestException('بازه کمپین نامعتبر است');
    }
    if (endAt < startAt) {
      throw new BadRequestException('تاریخ پایان باید بعد از شروع باشد');
    }
    return { startAt, endAt };
  }

  private normalizeCampaignStatus(
    status: unknown,
  ): 'draft' | 'active' | 'paused' | 'ended' {
    if (status === undefined || status === null || status === '')
      return 'active';
    if (
      status === 'draft' ||
      status === 'active' ||
      status === 'paused' ||
      status === 'ended'
    )
      return status;
    throw new BadRequestException('وضعیت کمپین نامعتبر است');
  }

  private async validatePromotionDefinition(
    userId: string,
    campaignType: string,
    description: string | null | undefined,
    metadata: Record<string, any> | null | undefined,
  ) {
    if (campaignType !== 'promotion') return;

    if (!description?.trim()) {
      throw new BadRequestException('توضیحات پروموشن الزامی است');
    }

    const promotion = metadata?.promotion;
    if (!promotion || typeof promotion !== 'object') {
      throw new BadRequestException('تنظیمات پروموشن کامل نیست');
    }

    if (!['percentage', 'fixed'].includes(String(promotion.type))) {
      throw new BadRequestException('نوع تخفیف پروموشن معتبر نیست');
    }

    if (
      !['all-products', 'specific-products', 'categories'].includes(
        String(promotion.target),
      )
    ) {
      throw new BadRequestException('محدوده اعمال پروموشن معتبر نیست');
    }

    if (promotion.type === 'percentage') {
      const percentage = Number(promotion.discountPercentage);
      if (!Number.isFinite(percentage) || percentage <= 0 || percentage > 100) {
        throw new BadRequestException(
          'درصد تخفیف پروموشن باید بین ۱ تا ۱۰۰ باشد',
        );
      }
    }

    if (promotion.type === 'fixed') {
      const amount = Number(promotion.discountAmount);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new BadRequestException(
          'مبلغ تخفیف پروموشن باید بیشتر از صفر باشد',
        );
      }
    }

    const minPurchase = Number(promotion.minPurchase || 0);
    if (!Number.isFinite(minPurchase) || minPurchase < 0) {
      throw new BadRequestException('حداقل خرید پروموشن معتبر نیست');
    }

    const membershipLevels = Array.isArray(promotion.membershipLevels)
      ? promotion.membershipLevels
          .map((value: unknown) => String(value || '').trim())
          .filter(Boolean)
      : [];

    const membershipTierIds = Array.isArray(promotion.membershipTierIds)
      ? promotion.membershipTierIds
          .map((value: unknown) => String(value || '').trim())
          .filter(Boolean)
      : [];

    const allCustomers = membershipLevels.includes('all');

    if (!allCustomers) {
      if (!membershipTierIds.length && !membershipLevels.length) {
        throw new BadRequestException(
          'حداقل یک سطح عضویت یا همه مشتریان را انتخاب کنید',
        );
      }

      const userTiers = await this.tiers.find({
        where: { userId },
        order: {
          priority: 'DESC',
          fromPoints: 'ASC',
        } as any,
      });

      const tierById = new Map(userTiers.map((tier) => [tier.id, tier]));
      const tierByName = new Map(
        userTiers.map((tier) => [tier.name.trim(), tier]),
      );

      if (membershipTierIds.length) {
        const invalidTierId = membershipTierIds.find(
          (tierId: string) => !tierById.has(tierId),
        );

        if (invalidTierId) {
          throw new BadRequestException(
            'یکی از سطح‌های انتخاب‌شده متعلق به این حساب نیست یا حذف شده است',
          );
        }
      } else {
        // سازگاری با پروموشن‌های قدیمی که فقط نام سطح را ذخیره کرده‌اند.
        const invalidTierName = membershipLevels.find(
          (tierName: string) => !tierByName.has(tierName),
        );

        if (invalidTierName) {
          throw new BadRequestException(
            `سطح «${invalidTierName}» در سطح‌بندی‌های این حساب وجود ندارد`,
          );
        }
      }
    }

    if (
      promotion.usageLimit !== undefined &&
      promotion.usageLimit !== null &&
      (!Number.isInteger(Number(promotion.usageLimit)) ||
        Number(promotion.usageLimit) < 1)
    ) {
      throw new BadRequestException(
        'محدودیت استفاده پروموشن باید عدد صحیح مثبت باشد',
      );
    }
  }

  async createCampaign(userId: string, body: CreateCampaignDto) {
    if (!body.title?.trim()) throw new BadRequestException('عنوان الزامی است');

    const { startAt, endAt } = this.parseCampaignDates(
      body.startAt,
      body.endAt,
    );
    const campaignType = body.type || 'festival';

    await this.validatePromotionDefinition(
      userId,
      campaignType,
      body.description,
      body.metadata,
    );

    const created = await this.campaigns
      .save(
        this.campaigns.create({
          userId,
          title: body.title.trim(),
          type: campaignType as any,
          status: this.normalizeCampaignStatus(body.status),
          startAt,
          endAt,
          occasionId: body.occasionId || null,
          description: body.description?.trim() || null,
          metadata: body.metadata || null,
          stats: {},
        }),
      )
      .then((campaign) => this.mapCampaignRow(campaign));

    this.clearCampaignCache(userId);
    return created;
  }

  async updateCampaign(userId: string, id: string, body: UpdateCampaignDto) {
    const campaign = await this.campaigns.findOne({
      where: { id, userId },
    });

    if (!campaign) throw new NotFoundException('کمپین یافت نشد');

    const nextTitle =
      body.title !== undefined ? body.title.trim() : campaign.title;
    if (!nextTitle) throw new BadRequestException('عنوان الزامی است');

    const nextType = body.type || campaign.type;
    const nextDescription =
      body.description !== undefined
        ? body.description?.trim() || null
        : campaign.description;
    const nextMetadata =
      body.metadata !== undefined
        ? { ...(campaign.metadata || {}), ...body.metadata }
        : campaign.metadata;

    await this.validatePromotionDefinition(
      userId,
      nextType,
      nextDescription,
      nextMetadata,
    );

    campaign.title = nextTitle;
    campaign.type = nextType as any;
    campaign.description = nextDescription;
    campaign.metadata = nextMetadata;

    if (body.status !== undefined) {
      campaign.status = this.normalizeCampaignStatus(body.status);
    }

    if (body.occasionId !== undefined) {
      campaign.occasionId = body.occasionId;
    }

    if (body.startAt !== undefined || body.endAt !== undefined) {
      const { startAt, endAt } = this.parseCampaignDates(
        body.startAt || campaign.startAt.toISOString(),
        body.endAt || campaign.endAt.toISOString(),
      );
      campaign.startAt = startAt;
      campaign.endAt = endAt;
    }

    const updated = this.mapCampaignRow(await this.campaigns.save(campaign));
    this.clearCampaignCache(userId);
    return updated;
  }

  async deleteCampaign(userId: string, id: string) {
    const c = await this.campaigns.findOne({ where: { id, userId } });
    if (!c) throw new NotFoundException('کمپین یافت نشد');
    await this.campaigns.remove(c);
    this.clearCampaignCache(userId);
    return { ok: true, id };
  }

  async campaignEffectiveness(userId: string, campaignId: string) {
    const campaign = await this.campaigns.findOne({
      where: { id: campaignId, userId },
    });
    if (!campaign) throw new NotFoundException('کمپین یافت نشد');
    const rows = await this.orders.query(
      `
      SELECT
        COUNT(o.id)::int AS "orderCount",
        COALESCE(SUM(o.total), 0)::numeric AS revenue,
        COUNT(DISTINCT o."customerId")::int AS "uniqueCustomers",
        COUNT(DISTINCT o."customerId") FILTER (WHERE c."isMember")::int AS "memberCustomers",
        COALESCE(SUM(o.total) FILTER (WHERE c."isMember"), 0)::numeric AS "memberRevenue"
      FROM orders o
      LEFT JOIN customers c ON c.id = o."customerId"
      WHERE o."userId" = $1
        AND o.status = ANY($2)
        AND o."dateCreated" >= $3
        AND o."dateCreated" <= $4
      `,
      [userId, SALE_STATUSES, campaign.startAt, campaign.endAt],
    );
    const newMembers = await this.customers.query(
      `
      SELECT COUNT(*)::int AS cnt
      FROM customers c
      WHERE c."userId" = $1 AND c."isMember" = true
        AND COALESCE(c."joinedAt", c."createdAt") >= $2
        AND COALESCE(c."joinedAt", c."createdAt") <= $3
      `,
      [userId, campaign.startAt, campaign.endAt],
    );
    const conversion = await this.memberToBuyerConversion(userId, {
      from: campaign.startAt.toISOString(),
      to: campaign.endAt.toISOString(),
    });
    const stats = {
      ...rows[0],
      newMembers: Number(newMembers[0]?.cnt || 0),
      conversionRate: conversion.rate,
      avgOrderValue:
        Number(rows[0]?.orderCount || 0) > 0
          ? Number(rows[0].revenue) / Number(rows[0].orderCount)
          : 0,
    };
    campaign.stats = stats;
    await this.campaigns.save(campaign);
    return { campaign: this.mapCampaignRow(campaign), stats };
  }
}
