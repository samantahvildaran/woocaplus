/**
 * ⚠️ DEV-ONLY load test — seeds FAKE bulk rows directly into Postgres.
 * DO NOT run against production. Prefer `scripts/seed-wp-realistic.ts`
 * which writes semi-realistic data into WordPress and syncs normally.
 *
 * Bulk seed + API latency bench for club analytics.
 * Usage:
 *   npx ts-node scripts/club-load-test.ts
 *   npx ts-node scripts/club-load-test.ts --customers=2000 --orders=8000 --sessions=5000 --campaigns=80
 */
if (process.env.NODE_ENV === 'production' || process.env.ALLOW_FAKE_DB_SEED !== '1') {
  console.error(
    'Refusing to run club-load-test: set ALLOW_FAKE_DB_SEED=1 explicitly (never on production).',
  );
  process.exit(1);
}
import { Client } from 'pg';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

// Load .env without dotenv dependency
(() => {
  try {
    const raw = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8');
    raw.split(/\r?\n/).forEach((line) => {
      const m = line.match(/^([^#=]+)=(.*)$/);
      if (!m) return;
      const k = m[1].trim();
      const v = m[2].trim();
      if (!process.env[k]) process.env[k] = v;
    });
  } catch {
    /* ignore */
  }
})();

function arg(name: string, fallback: number) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? Number(hit.slice(prefix.length)) : fallback;
}

const USER_ID = '08bd9b47-9896-4578-8c9d-eed376597dd0';
const TOKEN =
  process.env.LOAD_TEST_TOKEN ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIwOGJkOWI0Ny05ODk2LTQ1NzgtOGM5ZC1lZWQzNzY1OTdkZDAiLCJ1c2VybmFtZSI6InlvdXNvZiIsIm1vYmlsZSI6IjA5MTA3ODYwNDc1IiwicGxhbiI6InBsYW4tcHJvZmVzc2lvbmFsIiwiaWF0IjoxNzg0ODkwNjU0LCJleHAiOjE3ODU0OTU0NTR9.vRoljANwh22PsKzRxmov--8EwyLhh7Z8F4PB9hgs2nY';
const API = process.env.LOAD_TEST_API || 'http://localhost:3000/api';

const CUSTOMERS = arg('customers', 2500);
const ORDERS = arg('orders', 10000);
const SESSIONS = arg('sessions', 6000);
const CAMPAIGNS = arg('campaigns', 100);
const ABANDONED = arg('abandoned', 400);
const SKIP_SEED = process.argv.includes('--skip-seed');
const BATCH = 500;

const CATEGORIES = [
  'الکترونیک',
  'پوشاک',
  'خوراکی',
  'خانه',
  'زیبایی',
  'ورزش',
  'کتاب',
  'کودک',
  'خودرو',
  'عمومی',
];
const PRODUCTS = [
  'گوشی A',
  'لپتاپ B',
  'تیشرت C',
  'روغن D',
  'صندلی E',
  'کرم F',
  'دمبل G',
  'رمان H',
  'اسباب‌بازی I',
  'روغن موتور J',
  'هدفون K',
  'کیف L',
];
const TIERS = ['برنزی', 'نقره‌ای', 'طلایی', 'پلاتینیوم', null];
const STATUSES = ['completed', 'processing', 'completed', 'completed', 'cancelled'];

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function counts(client: Client) {
  const q = async (table: string) => {
    const r = await client.query(
      `SELECT COUNT(*)::int AS c FROM ${table} WHERE "userId"=$1`,
      [USER_ID],
    );
    return r.rows[0].c as number;
  };
  return {
    customers: await q('customers'),
    orders: await q('orders'),
    line_items: await q('order_line_items'),
    sessions: await q('site_sessions'),
    campaigns: await q('campaigns'),
    abandoned: await q('abandoned_carts'),
  };
}

async function seedCustomers(client: Client, n: number) {
  console.log(`Seeding ${n} customers...`);
  const stamp = Date.now() % 1_000_000_000;
  for (let i = 0; i < n; i += BATCH) {
    const size = Math.min(BATCH, n - i);
    const values: any[] = [];
    const placeholders: string[] = [];
    let p = 1;
    for (let j = 0; j < size; j++) {
      const id = randomUUID();
      const wpId = stamp + i + j + 1;
      const isMember = Math.random() < 0.65;
      const joined = isMember ? daysAgo(Math.floor(Math.random() * 400)) : null;
      const dob =
        Math.random() < 0.4
          ? daysAgo(365 * (18 + Math.floor(Math.random() * 40)))
          : null;
      const spent = Math.round(Math.random() * 50_000_000);
      const orderCount = Math.floor(Math.random() * 40);
      placeholders.push(
        `($${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++})`,
      );
      values.push(
        id,
        USER_ID,
        wpId,
        `مشتری`,
        `تست${i + j}`,
        `load${stamp}_${i + j}@test.local`,
        `09${String(100000000 + ((stamp + i + j) % 100000000)).slice(0, 9)}`,
        spent,
        orderCount,
        isMember,
        isMember ? `M${wpId}` : null,
        pick(TIERS),
        joined,
        dob,
        daysAgo(Math.floor(Math.random() * 120)),
      );
    }
    await client.query(
      `INSERT INTO customers (
        id, "userId", "wpCustomerId", "firstName", "lastName", email, phone,
        "totalSpent", "orderCount", "isMember", "memberCode", "loyaltyTier",
        "joinedAt", "dateOfBirth", "lastOrderAt"
      ) VALUES ${placeholders.join(',')}`,
      values,
    );
  }
}

async function seedOrdersAndItems(client: Client, customerIds: string[], n: number) {
  console.log(`Seeding ${n} orders + line items...`);
  // Find max wpOrderId to avoid unique conflicts
  const maxWp = await client.query(
    `SELECT COALESCE(MAX("wpOrderId"), 800000)::int AS m FROM orders WHERE "userId"=$1`,
    [USER_ID],
  );
  let wpBase = Number(maxWp.rows[0].m) + 1;

  for (let i = 0; i < n; i += BATCH) {
    const size = Math.min(BATCH, n - i);
    const orderRows: any[] = [];
    const itemRows: any[] = [];

    for (let j = 0; j < size; j++) {
      const orderId = randomUUID();
      const wpOrderId = wpBase++;
      const customerId = pick(customerIds);
      const status = pick(STATUSES);
      const orderedAt = daysAgo(Math.floor(Math.random() * 365));
      const total = Math.round(100_000 + Math.random() * 5_000_000);
      const isMember = Math.random() < 0.6;
      orderRows.push({
        orderId,
        wpOrderId,
        customerId,
        status,
        orderedAt,
        total,
        isMember,
      });

      const lineCount = 1 + Math.floor(Math.random() * 3);
      for (let k = 0; k < lineCount; k++) {
        const productName = pick(PRODUCTS);
        const cat = pick(CATEGORIES);
        const qty = 1 + Math.floor(Math.random() * 4);
        const lineTotal = Math.round(total / lineCount);
        itemRows.push({
          id: randomUUID(),
          orderId,
          wpOrderId,
          customerId,
          wpProductId: 1000 + PRODUCTS.indexOf(productName),
          productName,
          qty,
          lineTotal,
          categories: [cat],
          orderedAt,
          status,
          isMember,
        });
      }
    }

    // orders
    {
      const values: any[] = [];
      const ph: string[] = [];
      let p = 1;
      for (const o of orderRows) {
        ph.push(
          `($${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++})`,
        );
        values.push(
          o.orderId,
          USER_ID,
          o.wpOrderId,
          String(o.wpOrderId),
          o.status,
          o.total,
          o.customerId,
          o.orderedAt,
          o.status === 'completed' ? o.orderedAt : null,
          o.orderedAt,
        );
      }
      await client.query(
        `INSERT INTO orders (
          id, "userId", "wpOrderId", "orderNumber", status, total, "customerId",
          "dateCreated", "dateCompleted", "createdAt"
        ) VALUES ${ph.join(',')}
        ON CONFLICT ("userId", "wpOrderId") DO NOTHING`,
        values,
      );
    }

    // line items
    {
      const values: any[] = [];
      const ph: string[] = [];
      let p = 1;
      for (const it of itemRows) {
        ph.push(
          `($${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++})`,
        );
        values.push(
          it.id,
          USER_ID,
          it.orderId,
          it.wpOrderId,
          it.customerId,
          it.wpProductId,
          it.productName,
          it.qty,
          it.lineTotal,
          it.categories,
          it.orderedAt,
          it.status,
          it.isMember,
        );
      }
      await client.query(
        `INSERT INTO order_line_items (
          id, "userId", "orderId", "wpOrderId", "customerId", "wpProductId",
          "productName", quantity, "lineTotal", categories, "orderedAt",
          "orderStatus", "isMemberOrder"
        ) VALUES ${ph.join(',')}`,
        values,
      );
    }
  }
}

async function seedSessions(client: Client, customerIds: string[], n: number) {
  console.log(`Seeding ${n} sessions...`);
  for (let i = 0; i < n; i += BATCH) {
    const size = Math.min(BATCH, n - i);
    const values: any[] = [];
    const ph: string[] = [];
    let p = 1;
    for (let j = 0; j < size; j++) {
      const started = daysAgo(Math.floor(Math.random() * 29));
      const duration = 5 + Math.floor(Math.random() * 900);
      const last = new Date(started.getTime() + duration * 1000);
      const isMember = Math.random() < 0.5;
      ph.push(
        `($${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++})`,
      );
      values.push(
        randomUUID(),
        USER_ID,
        `v_load_${i + j}_${Math.random().toString(36).slice(2, 8)}`,
        isMember ? pick(customerIds) : null,
        isMember,
        started,
        last,
        duration,
        1 + Math.floor(Math.random() * 20),
      );
    }
    await client.query(
      `INSERT INTO site_sessions (
        id, "userId", "visitorKey", "customerId", "isMember",
        "startedAt", "lastSeenAt", "durationSeconds", "pageViews"
      ) VALUES ${ph.join(',')}`,
      values,
    );
  }
}

async function seedCampaigns(client: Client, n: number) {
  console.log(`Seeding ${n} campaigns...`);
  const types = ['festival', 'birthday', 'promotion', 'custom'];
  const statuses = ['active', 'draft', 'paused', 'ended'];
  for (let i = 0; i < n; i += BATCH) {
    const size = Math.min(BATCH, n - i);
    const values: any[] = [];
    const ph: string[] = [];
    let p = 1;
    for (let j = 0; j < size; j++) {
      const start = daysAgo(Math.floor(Math.random() * 180));
      const end = new Date(start.getTime() + (3 + Math.floor(Math.random() * 30)) * 86400000);
      const stats = {
        orderCount: Math.floor(Math.random() * 200),
        revenue: Math.round(Math.random() * 80_000_000),
        uniqueCustomers: Math.floor(Math.random() * 150),
        memberCustomers: Math.floor(Math.random() * 80),
        conversionRate: Math.random() * 0.4,
        avgOrderValue: Math.round(Math.random() * 2_000_000),
        newMembers: Math.floor(Math.random() * 40),
      };
      ph.push(
        `($${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++})`,
      );
      values.push(
        randomUUID(),
        USER_ID,
        `کمپین تست بار ${i + j + 1}`,
        pick(types),
        pick(statuses),
        start,
        end,
        `توضیح کمپین بار ${i + j + 1}`,
        JSON.stringify(stats),
        JSON.stringify({
          goal: 'فروش',
          link: 'https://example.com',
          budget: { total: '10000000', daily: '500000', strategy: 'smart' },
        }),
      );
    }
    await client.query(
      `INSERT INTO campaigns (
        id, "userId", title, type, status, "startAt", "endAt",
        description, stats, metadata
      ) VALUES ${ph.join(',')}`,
      values,
    );
  }
}

async function seedAbandoned(client: Client, customerIds: string[], n: number) {
  console.log(`Seeding ${n} abandoned carts...`);
  for (let i = 0; i < n; i += BATCH) {
    const size = Math.min(BATCH, n - i);
    const values: any[] = [];
    const ph: string[] = [];
    let p = 1;
    for (let j = 0; j < size; j++) {
      const customerId = pick(customerIds);
      const total = Math.round(50_000 + Math.random() * 3_000_000);
      const itemCount = 1 + Math.floor(Math.random() * 4);
      const items = Array.from({ length: itemCount }, (_, k) => ({
        name: pick(PRODUCTS),
        qty: 1,
        total: Math.round(total / itemCount),
        product_id: 1000 + k,
      }));
      ph.push(
        `($${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++})`,
      );
      values.push(
        randomUUID(),
        USER_ID,
        `cart_load_${i + j}`,
        customerId,
        `load${i + j}@test.local`,
        `0912${String(1000000 + i + j).slice(0, 7)}`,
        Math.random() < 0.5,
        JSON.stringify(items),
        itemCount,
        total,
        'plugin',
        daysAgo(1 + Math.floor(Math.random() * 20)),
      );
    }
    await client.query(
      `INSERT INTO abandoned_carts (
        id, "userId", "wpCartKey", "customerId", "customerEmail", "customerPhone",
        "isMember", items, "itemCount", "cartTotal", source, "abandonedAt"
      ) VALUES ${ph.join(',')}`,
      values,
    );
  }
}

async function seedCategorySettings(client: Client) {
  for (const cat of CATEGORIES) {
    await client.query(
      `INSERT INTO category_repurchase_settings (id, "userId", "categoryName", "repurchaseDays")
       VALUES ($1,$2,$3,$4)
       ON CONFLICT ("userId", "categoryName") DO UPDATE SET "repurchaseDays"=EXCLUDED."repurchaseDays"`,
      [randomUUID(), USER_ID, cat, 30 + Math.floor(Math.random() * 300)],
    );
  }
}

async function apiGet(path: string) {
  const t0 = Date.now();
  const res = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  });
  const ms = Date.now() - t0;
  let body: any = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { path, status: res.status, ms, ok: res.ok, body };
}

async function apiJson(method: string, path: string, body?: any) {
  const t0 = Date.now();
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const ms = Date.now() - t0;
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { path: `${method} ${path}`, status: res.status, ms, ok: res.ok, body: data };
}

async function benchApis() {
  const from = daysAgo(90).toISOString();
  const to = new Date().toISOString();
  const qs = `from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

  const endpoints = [
    `/club/settings`,
    `/club/categories/repurchase`,
    `/club/reports/sales/summary?${qs}`,
    `/club/reports/sales/products?${qs}&sortBy=amount&limit=50`,
    `/club/reports/sales/categories?${qs}&sortBy=qty`,
    `/club/reports/sales/heatmap?${qs}&membersOnly=false`,
    `/club/reports/retention?days=90`,
    `/club/reports/top-customers?period=90&limit=10`,
    `/club/reports/tiers`,
    `/club/reports/conversion?days=30`,
    `/club/reports/birthdays?days=7`,
    `/club/reports/churn?days=90`,
    `/club/reports/vip`,
    `/club/reports/clv?period=90`,
    `/club/reports/revenue?${qs}`,
    `/club/reports/cross-sell?${qs}&minSupport=3`,
    `/club/reports/online?${qs}`,
    `/club/reports/abandoned-carts?${qs}&limit=50`,
    `/club/occasions`,
    `/club/campaigns`,
    `/club/campaigns/overview`,
  ];

  console.log('\n=== API latency bench ===');
  const results: Array<{
    path: string;
    status: number;
    ms: number;
    ok: boolean;
    note?: string;
  }> = [];

  for (const ep of endpoints) {
    const r = await apiGet(ep);
    let note = '';
    if (Array.isArray(r.body)) note = `rows=${r.body.length}`;
    else if (r.body?.items) note = `items=${r.body.items.length}`;
    else if (r.body?.campaigns) note = `campaigns=${r.body.campaigns.length}`;
    else if (r.body?.stats) note = 'has_stats';
    results.push({ path: r.path, status: r.status, ms: r.ms, ok: r.ok, note });
    console.log(
      `${r.ok ? 'OK' : 'FAIL'} ${String(r.ms).padStart(5)}ms  ${r.status}  ${r.path}  ${note}`,
    );
  }

  // Campaign CRUD under load
  console.log('\n=== Campaign CRUD ===');
  const created = await apiJson('POST', '/club/campaigns', {
    title: `کمپین بنچ ${Date.now()}`,
    type: 'festival',
    startAt: daysAgo(7).toISOString(),
    endAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    description: 'تست بار',
    status: 'active',
    metadata: { goal: 'فروش', budget: { total: '1', daily: '1', strategy: 'smart' } },
  });
  console.log(
    `${created.ok ? 'OK' : 'FAIL'} ${created.ms}ms create id=${created.body?.id || '-'}`,
  );
  results.push({
    path: created.path,
    status: created.status,
    ms: created.ms,
    ok: created.ok,
  });

  if (created.body?.id) {
    const id = created.body.id as string;
    const patched = await apiJson('PATCH', `/club/campaigns/${id}`, {
      title: `کمپین بنچ ویرایش‌شده ${Date.now()}`,
      status: 'paused',
    });
    console.log(`${patched.ok ? 'OK' : 'FAIL'} ${patched.ms}ms patch`);
    results.push({
      path: patched.path,
      status: patched.status,
      ms: patched.ms,
      ok: patched.ok,
    });

    const got = await apiGet(`/club/campaigns/${id}`);
    console.log(`${got.ok ? 'OK' : 'FAIL'} ${got.ms}ms get`);
    results.push({ path: got.path, status: got.status, ms: got.ms, ok: got.ok });

    const eff = await apiGet(`/club/campaigns/${id}/effectiveness`);
    console.log(`${eff.ok ? 'OK' : 'FAIL'} ${eff.ms}ms effectiveness`);
    results.push({ path: eff.path, status: eff.status, ms: eff.ms, ok: eff.ok });

    const del = await apiJson('DELETE', `/club/campaigns/${id}`);
    console.log(`${del.ok ? 'OK' : 'FAIL'} ${del.ms}ms delete`);
    results.push({ path: del.path, status: del.status, ms: del.ms, ok: del.ok });
  }

  // Parallel burst on heaviest endpoints
  console.log('\n=== Parallel burst (8x heavy reports) ===');
  const heavy = [
    `/club/reports/sales/products?${qs}&sortBy=amount&limit=50`,
    `/club/reports/cross-sell?${qs}&minSupport=3`,
    `/club/reports/sales/heatmap?${qs}`,
    `/club/campaigns/overview`,
    `/club/reports/retention?days=90`,
    `/club/reports/top-customers?period=90&limit=10`,
    `/club/reports/online?${qs}`,
    `/club/reports/clv?period=90`,
  ];
  const t0 = Date.now();
  const burst = await Promise.all(heavy.map((p) => apiGet(p)));
  const wall = Date.now() - t0;
  burst.forEach((r) =>
    console.log(`${r.ok ? 'OK' : 'FAIL'} ${String(r.ms).padStart(5)}ms  ${r.path}`),
  );
  console.log(`Parallel wall time: ${wall}ms`);

  const failed = results.filter((r) => !r.ok);
  const slow = results.filter((r) => r.ms > 3000);
  const maxMs = Math.max(...results.map((r) => r.ms), ...burst.map((r) => r.ms));
  const avgMs =
    results.reduce((s, r) => s + r.ms, 0) / Math.max(results.length, 1);

  return {
    totalChecks: results.length + burst.length,
    failed: failed.length + burst.filter((b) => !b.ok).length,
    slowOver3s: slow.length + burst.filter((b) => b.ms > 3000).length,
    maxMs,
    avgMs: Math.round(avgMs),
    parallelWallMs: wall,
    results,
    burst,
  };
}

async function main() {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE || 'woocaplus_customers',
  });
  await client.connect();

  console.log('=== Before seed ===');
  const before = await counts(client);
  console.log(before);

  if (!SKIP_SEED) {
    const needCustomers = Math.max(CUSTOMERS, 2500);
    await seedCustomers(client, needCustomers);

    const customerRes = await client.query(
      `SELECT id FROM customers WHERE "userId"=$1`,
      [USER_ID],
    );
    let customerIds = customerRes.rows.map((r) => r.id as string);
    if (customerIds.length === 0) {
      throw new Error('No customers available after seed');
    }
    console.log(`Using ${customerIds.length} customers for related data`);

    await seedOrdersAndItems(client, customerIds, ORDERS);
    await seedSessions(client, customerIds, SESSIONS);
    await seedCampaigns(client, CAMPAIGNS);
    await seedAbandoned(client, customerIds, ABANDONED);
    await seedCategorySettings(client);

    console.log('\n=== After seed ===');
    console.log(await counts(client));
  } else {
    console.log('Skipping seed (--skip-seed)');
  }

  await client.end();

  const bench = await benchApis();
  console.log('\n=== SUMMARY ===');
  console.log(
    JSON.stringify(
      {
        api: {
          totalChecks: bench.totalChecks,
          failed: bench.failed,
          slowOver3s: bench.slowOver3s,
          maxMs: bench.maxMs,
          avgMs: bench.avgMs,
          parallelWallMs: bench.parallelWallMs,
        },
      },
      null,
      2,
    ),
  );

  if (bench.failed > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
