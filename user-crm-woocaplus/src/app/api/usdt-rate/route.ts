import { NextResponse } from "next/server";

// نرخ USDTIRT از نوبیتکس (market/stats با usdt-rls) — خروجی ریال است و به تومان تبدیل می‌شود.
// این مسیر سمت سرور فراخوانی می‌شود تا مشکل CORS و محدودیت مرورگر پیش نیاید.
export const revalidate = 0;

export async function GET() {
  try {
    const res = await fetch(
      "https://apiv2.nobitex.ir/market/stats?srcCurrency=usdt&dstCurrency=rls",
      {
        headers: { Accept: "application/json" },
        // کش کوتاه سمت سرور تا از محدودیت نرخ (۲۰ درخواست در دقیقه) عبور نکنیم
        next: { revalidate: 30 },
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        { success: false, message: "خطا در دریافت نرخ از نوبیتکس" },
        { status: 502 }
      );
    }

    const data = (await res.json()) as {
      status?: string;
      stats?: { "usdt-rls"?: { latest?: string; bestBuy?: string; bestSell?: string } };
    };

    const stat = data?.stats?.["usdt-rls"];
    const rialLatest = parseFloat(stat?.latest || "0");

    if (!rialLatest || rialLatest <= 0) {
      return NextResponse.json(
        { success: false, message: "نرخ نامعتبر است" },
        { status: 502 }
      );
    }

    // نوبیتکس مقدار را به ریال برمی‌گرداند؛ برای تومان بر ۱۰ تقسیم می‌شود.
    const toman = Math.round(rialLatest / 10);

    return NextResponse.json({
      success: true,
      symbol: "USDTIRT",
      rialLatest,
      toman,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "خطا در ارتباط با سرویس نرخ" },
      { status: 500 }
    );
  }
}
