/**
 * Seed semi-realistic WooCommerce data into local shop-pro.local for CRM testing.
 *
 * Usage:
 *   npx ts-node scripts/seed-wp-realistic.ts
 *
 * Env (optional):
 *   WP_URL=http://shop-pro.local
 *   WP_USER=yousof
 *   WP_APP_PASSWORD=xxxx
 */

const WP_URL = (process.env.WP_URL || 'http://shop-pro.local').replace(/\/$/, '');
const WP_USER = process.env.WP_USER || 'yousof';
const WP_APP_PASSWORD =
  process.env.WP_APP_PASSWORD || '2j0V p5vp wuOs bbao fPJG NO1D';

const AUTH =
  'Basic ' +
  Buffer.from(`${WP_USER}:${WP_APP_PASSWORD}`).toString('base64');

const FIRST = [
  'علی', 'رضا', 'محمد', 'حسین', 'امیر', 'مهدی', 'سعید', 'احسان', 'پویا', 'کیان',
  'سارا', 'مریم', 'زهرا', 'نرگس', 'نازنین', 'الهام', 'فاطمه', 'نیلوفر', 'آیدا', 'هستی',
  'یوسف', 'آرش', 'بهرام', 'کامران', 'نیما', 'شیدا', 'پریسا', 'مینا', 'گلناز', 'روژین',
];
const LAST = [
  'محمدی', 'رضایی', 'حسینی', 'کریمی', 'موسوی', 'جعفری', 'احمدی', 'نوری', 'کاظمی', 'صادقی',
  'اکبری', 'طاهری', 'باقری', 'شریفی', 'مرادی', 'یوسفی', 'حیدری', 'رستمی', 'فرهادی', 'اسدی',
];
const CITIES: Array<{ city: string; state: string; postcode: string }> = [
  { city: 'تهران', state: 'THR', postcode: '15119' },
  { city: 'اصفهان', state: 'ESF', postcode: '81391' },
  { city: 'شیراز', state: 'FRS', postcode: '71364' },
  { city: 'مشهد', state: 'RZH', postcode: '91779' },
  { city: 'تبریز', state: 'EAZ', postcode: '51368' },
  { city: 'یزد', state: 'YZD', postcode: '89158' },
  { city: 'اردکان', state: 'YZD', postcode: '89518' },
  { city: 'کرج', state: 'ALB', postcode: '31499' },
  { city: 'اهواز', state: 'KHU', postcode: '61335' },
  { city: 'رشت', state: 'GIL', postcode: '41446' },
];

const EXTRA_PRODUCTS = [
  { name: 'هدفون بی‌سیم پرو', price: '2850000', stock: 40 },
  { name: 'اسپیکر بلوتوث قابل‌حمل', price: '1650000', stock: 55 },
  { name: 'پاوربانک ۲۰۰۰۰ میلی‌آمپر', price: '980000', stock: 80 },
  { name: 'ماوس بی‌سیم ارگونومیک', price: '720000', stock: 60 },
  { name: 'کیبورد مکانیکال RGB', price: '3100000', stock: 35 },
  { name: 'وب‌کم Full HD', price: '1450000', stock: 45 },
  { name: 'هارد اکسترنال ۱ ترابایت', price: '2450000', stock: 50 },
  { name: 'فلش ۶۴ گیگابایت', price: '390000', stock: 120 },
];

function rand<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function irPhone(i: number) {
  const prefix = ['0912', '0913', '0914', '0915', '0916', '0917', '0918', '0919', '0990', '0935'][
    i % 10
  ];
  return `${prefix}${String(1000000 + ((i * 7919) % 9000000)).slice(0, 7)}`;
}

async function wc(
  method: string,
  path: string,
  body?: unknown,
): Promise<{ ok: boolean; status: number; data: any }> {
  const res = await fetch(`${WP_URL}/wp-json/wc/v3${path}`, {
    method,
    headers: {
      Authorization: AUTH,
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  return { ok: res.ok, status: res.status, data };
}

async function listAllProducts(): Promise<any[]> {
  const all: any[] = [];
  let page = 1;
  while (true) {
    const r = await wc('GET', `/products?per_page=50&page=${page}&status=publish`);
    if (!r.ok || !Array.isArray(r.data) || r.data.length === 0) break;
    all.push(...r.data);
    if (r.data.length < 50) break;
    page++;
  }
  return all;
}

async function ensureProducts(): Promise<number[]> {
  const existing = await listAllProducts();
  const ids = existing.map((p) => Number(p.id)).filter(Boolean);
  console.log(`Existing products: ${ids.length}`);

  for (const p of EXTRA_PRODUCTS) {
    if (existing.some((e) => e.name === p.name)) continue;
    const r = await wc('POST', '/products', {
      name: p.name,
      type: 'simple',
      regular_price: p.price,
      status: 'publish',
      manage_stock: true,
      stock_quantity: p.stock,
      description: `${p.name} — کالای تست شبه‌واقعی فروشگاه`,
    });
    if (r.ok) {
      ids.push(Number(r.data.id));
      console.log(`+ product ${r.data.id} ${p.name}`);
    } else {
      console.warn(`product fail ${p.name}`, r.status, r.data?.message);
    }
  }
  return [...new Set(ids)];
}

async function createCustomers(n: number): Promise<number[]> {
  const ids: number[] = [];
  for (let i = 0; i < n; i++) {
    const first = rand(FIRST);
    const last = rand(LAST);
    const loc = rand(CITIES);
    const email = `crm.test.${Date.now().toString(36)}.${i}@example.ir`;
    const phone = irPhone(i + 30);
    const r = await wc('POST', '/customers', {
      email,
      first_name: first,
      last_name: last,
      username: `crm_u_${Date.now().toString(36)}_${i}`,
      password: `TestPass!${1000 + i}`,
      billing: {
        first_name: first,
        last_name: last,
        company: '',
        address_1: `خیابان نمونه، پلاک ${randInt(1, 120)}`,
        address_2: '',
        city: loc.city,
        state: loc.state,
        postcode: loc.postcode,
        country: 'IR',
        email,
        phone,
      },
      shipping: {
        first_name: first,
        last_name: last,
        address_1: `خیابان نمونه، پلاک ${randInt(1, 120)}`,
        city: loc.city,
        state: loc.state,
        postcode: loc.postcode,
        country: 'IR',
      },
    });
    if (r.ok) {
      ids.push(Number(r.data.id));
      if (i % 10 === 0) console.log(`customers ${i + 1}/${n}`);
    } else {
      console.warn(`customer fail`, r.status, r.data?.code || r.data?.message);
    }
  }
  return ids;
}

function pastDate(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(randInt(9, 22), randInt(0, 59), randInt(0, 59), 0);
  return d.toISOString();
}

async function createOrders(
  customerIds: number[],
  productIds: number[],
  n: number,
) {
  const statuses = [
    'completed',
    'completed',
    'completed',
    'completed',
    'processing',
    'on-hold',
    'cancelled',
    'refunded',
  ];
  let ok = 0;
  for (let i = 0; i < n; i++) {
    const cid = rand(customerIds);
    const itemCount = randInt(1, 3);
    const used = new Set<number>();
    const line_items: Array<{ product_id: number; quantity: number }> = [];
    for (let k = 0; k < itemCount; k++) {
      let pid = rand(productIds);
      let guard = 0;
      while (used.has(pid) && guard++ < 10) pid = rand(productIds);
      used.add(pid);
      line_items.push({ product_id: pid, quantity: randInt(1, 2) });
    }
    const status = rand(statuses);
    const daysAgo = randInt(0, 340);
    const r = await wc('POST', '/orders', {
      customer_id: cid,
      status,
      set_paid: status === 'completed' || status === 'processing',
      line_items,
      date_created: pastDate(daysAgo),
      date_paid:
        status === 'completed' || status === 'processing'
          ? pastDate(daysAgo)
          : undefined,
    });
    if (r.ok) {
      ok++;
      if (ok % 25 === 0) console.log(`orders ${ok}/${n}`);
    } else {
      console.warn(`order fail`, r.status, r.data?.message || r.data?.code);
    }
  }
  return ok;
}

async function listCustomerIds(): Promise<number[]> {
  const ids: number[] = [];
  let page = 1;
  while (true) {
    const r = await wc('GET', `/customers?per_page=50&page=${page}&role=all`);
    if (!r.ok || !Array.isArray(r.data) || r.data.length === 0) break;
    for (const c of r.data) ids.push(Number(c.id));
    if (r.data.length < 50) break;
    page++;
  }
  return ids;
}

async function main() {
  console.log(`Seeding WP at ${WP_URL} ...`);
  const ping = await fetch(`${WP_URL}/wp-json/wc/v3/system_status`, {
    headers: { Authorization: AUTH },
  });
  if (!ping.ok) {
    // system_status may be restricted; try products
    const p = await wc('GET', '/products?per_page=1');
    if (!p.ok) throw new Error(`Cannot reach WC API: ${p.status}`);
  }

  const productIds = await ensureProducts();
  if (!productIds.length) throw new Error('No products available');

  console.log('Creating ~45 customers...');
  const newCustomers = await createCustomers(45);
  const allCustomers = [...new Set([...(await listCustomerIds()), ...newCustomers])];
  console.log(`Customer pool: ${allCustomers.length}`);

  console.log('Creating ~180 orders across ~12 months...');
  const created = await createOrders(allCustomers, productIds, 180);
  console.log(`Done. Orders created: ${created}`);
  console.log('Next: POST http://localhost:3000/api/plugin/sync-all');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
