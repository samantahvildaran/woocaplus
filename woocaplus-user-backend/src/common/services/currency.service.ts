import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { usdToTomanCeil } from '../utils/money.util';

// نرخ لحظه‌ای دلار (USDT) به تومان از اردربوک نوبیتکس (میانگین بهترین
// خرید/فروش)، با کش کوتاه‌مدت تا هر پیام هوش مصنوعی باعث یک درخواست جدید
// به نوبیتکس نشود.
@Injectable()
export class CurrencyService {
  private readonly logger = new Logger(CurrencyService.name);
  private readonly CACHE_TTL_MS = 5 * 60 * 1000; // ۵ دقیقه
  private readonly REQUEST_TIMEOUT_MS = 8_000;

  private cachedRate: number | null = null;
  private cachedAt = 0;

  async getUsdToTomanRate(): Promise<number> {
    const now = Date.now();
    if (this.cachedRate && now - this.cachedAt < this.CACHE_TTL_MS) {
      return this.cachedRate;
    }

    try {
      const res = await fetch('https://apiv2.nobitex.ir/v3/orderbook/USDTIRT', {
        signal: AbortSignal.timeout(this.REQUEST_TIMEOUT_MS),
      });
      if (!res.ok) {
        return this.requireCachedRate();
      }

      const data = (await res.json()) as {
        bids?: [string, string][];
        asks?: [string, string][];
      };
      const bestBid = parseFloat(data?.bids?.[0]?.[0] || '0');
      const bestAsk = parseFloat(data?.asks?.[0]?.[0] || '0');

      if (bestBid > 0 && bestAsk > 0) {
        const midRial = (bestBid + bestAsk) / 2;
        this.cachedRate = Math.round(midRial / 10); // ریال به تومان
        this.cachedAt = now;
        return this.cachedRate;
      }

      return this.requireCachedRate();
    } catch (error: any) {
      this.logger.warn(
        `Nobitex rate fetch failed: ${error?.name || 'unknown'}`,
      );
      return this.requireCachedRate();
    }
  }

  private requireCachedRate(): number {
    if (this.cachedRate) return this.cachedRate;
    throw new ServiceUnavailableException(
      'نرخ ارز موقتاً در دسترس نیست؛ لطفاً دوباره تلاش کنید',
    );
  }

  /** هزینه دلاری → تومان صحیح با سقف به بالا (جلوگیری از کم‌کسر شدن). */
  async usdToToman(usdAmount: number): Promise<number> {
    const rate = await this.getUsdToTomanRate();
    return usdToTomanCeil(usdAmount, rate);
  }

  async convertUsd(usdAmount: number): Promise<{
    rate: number;
    toman: number;
  }> {
    const rate = await this.getUsdToTomanRate();
    return { rate, toman: usdToTomanCeil(usdAmount, rate) };
  }
}
