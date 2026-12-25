import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import OpenAI from 'openai';
import { Chat } from './entities/chat.entity';
import { Message } from './entities/message.entity';
import { Customer } from '../customers/entities/customer.entity';
import { Order } from '../customers/entities/order.entity';
import { Product } from '../products/entities/product.entity';
import { OrderStatus } from '../customers/entities/order.entity';
import { UsersService } from '../users/users.service';
import { CurrencyService } from '../common/services/currency.service';
import { WalletService } from '../wallet/wallet.service';
import { DailySuggestion } from './entities/daily-suggestion.entity';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly openai: OpenAI;
  private readonly MAX_COMPLETION_TOKENS = 2000;
  private readonly MAX_CONTEXT_ITEMS = 20;
  private readonly MAX_CONTEXT_FIELD_LENGTH = 500;
  private readonly MAX_CHAT_HISTORY_MESSAGES = 20;
  private readonly MAX_DAILY_SUGGESTION_CUSTOMERS = 30;
  private readonly MAX_DAILY_SUGGESTION_ORDERS = 50;
  private readonly MAX_DAILY_SUGGESTION_PRODUCTS = 10;
  private readonly MAX_DAILY_SUGGESTION_COMPLETION_TOKENS = 800;
  private readonly messageIdempotency = new Map<
    string,
    Promise<Awaited<ReturnType<AiService['sendMessageInternal']>>>
  >();
  private readonly dailySuggestionIdempotency = new Map<
    string,
    Promise<Awaited<ReturnType<AiService['getDailySuggestion']>>>
  >();

  constructor(
    @InjectRepository(Chat)
    private chatRepository: Repository<Chat>,
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
    @InjectRepository(DailySuggestion)
    private dailySuggestionRepository: Repository<DailySuggestion>,
    private readonly usersService: UsersService,
    private readonly currencyService: CurrencyService,
    private readonly walletService: WalletService,
  ) {
    this.openai = new OpenAI({
      apiKey: process.env.AI_API_KEY || '',
      baseURL: process.env.AI_API_URL || 'https://api.gapgpt.app/v1',
    });
  }

  async createChat(userId: string, dto: { title?: string; model?: string }) {
    const chat = this.chatRepository.create({
      title: dto.title || 'چت جدید',
      model: dto.model || process.env.AI_DEFAULT_MODEL || 'gpt-4.1-mini',
      userId,
    });
    return this.chatRepository.save(chat);
  }

  async getUserChats(userId: string) {
    return this.chatRepository.find({
      where: { userId },
      order: { updatedAt: 'DESC' },
    });
  }

  async getChat(chatId: string, userId: string) {
    const chat = await this.chatRepository.findOne({
      where: { id: chatId, userId },
    });
    if (!chat) throw new NotFoundException('چت یافت نشد');

    const messages = await this.messageRepository.find({
      where: { chatId: chat.id },
      order: { createdAt: 'ASC' },
    });

    return { ...chat, messages };
  }

  async deleteChat(chatId: string, userId: string) {
    const chat = await this.chatRepository.findOne({
      where: { id: chatId, userId },
    });
    if (!chat) throw new NotFoundException('چت یافت نشد');
    await this.chatRepository.softRemove(chat);
    return { message: 'چت با موفقیت حذف شد' };
  }

  async getStatus(userId: string) {
    const { balance } = await this.walletService.getAiCreditBalance(userId);
    const model = process.env.AI_DEFAULT_MODEL || 'gpt-4.1-mini';
    return {
      enabled: Boolean(process.env.AI_API_KEY),
      balance,
      currency: 'IRT',
      markupPercent: 10,
      model,
      maxMessageCharacters: 4000,
    };
  }

  async sendMessage(
    chatId: string,
    userId: string,
    rawContent: string,
    idempotencyKey?: string,
  ) {
    const key = idempotencyKey ? `${userId}:${chatId}:${idempotencyKey}` : null;
    if (key) {
      const running = this.messageIdempotency.get(key);
      if (running) return running;
      const operation = this.sendMessageInternal(chatId, userId, rawContent);
      this.messageIdempotency.set(key, operation);
      try {
        return await operation;
      } finally {
        this.messageIdempotency.delete(key);
      }
    }
    return this.sendMessageInternal(chatId, userId, rawContent);
  }

  private async sendMessageInternal(
    chatId: string,
    userId: string,
    rawContent: string,
  ) {
    const content = rawContent.trim();
    if (!content) throw new BadRequestException('متن پیام الزامی است');
    if (!process.env.AI_API_KEY) {
      throw new ServiceUnavailableException('سرویس هوش مصنوعی فعال نیست');
    }
    const chat = await this.chatRepository.findOne({
      where: { id: chatId, userId },
    });
    if (!chat) throw new NotFoundException('چت یافت نشد');

    const contextData = await this.buildContextData(userId);
    const previousMessages = await this.messageRepository.find({
      where: { chatId: chat.id },
      order: { createdAt: 'DESC' },
      take: this.MAX_CHAT_HISTORY_MESSAGES,
    });
    previousMessages.reverse();

    const systemContent = `شما یک دستیار هوشمند مدیریت کسب‌وکار هستید. به کاربر کمک می‌کنید داده‌های فروشگاهش را تحلیل کند، کمپین بسازد، و پاداش پیشنهاد دهد.

داده‌های فعلی کاربر:
- مشتریان: ${JSON.stringify(contextData.customers)}
- سفارشات: ${JSON.stringify(contextData.orders)}
- محصولات: ${JSON.stringify(contextData.products)}

پاسخ‌های خود را به صورت مفید، دقیق و به زبان فارسی ارائه دهید.`;

    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemContent },
      ...previousMessages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
      { role: 'user', content },
    ];

    const model = chat.model || process.env.AI_DEFAULT_MODEL || 'gpt-4.1-mini';

    // سقف هزینه با max_tokens رزرو می‌شود تا قبل از API موجودی قفل شود
    const estimatedPromptTokens = this.estimatePromptTokens(messages);
    const estimatedProviderUsd = this.calculateCost(
      model,
      estimatedPromptTokens,
      this.MAX_COMPLETION_TOKENS,
    );
    const estimatedUsd = this.walletService.applyAiMarkup(estimatedProviderUsd);
    const { rate: preRate, toman: estimatedToman } =
      await this.currencyService.convertUsd(estimatedUsd);

    const reservation = await this.walletService.reserveAiCredit({
      userId,
      amountToman: estimatedToman,
      usdAmount: estimatedUsd,
      usdRate: preRate,
      model,
      description: `رزرو سقف مصرف AI مدل ${model}`,
    });

    const userMessage = this.messageRepository.create({
      chatId: chat.id,
      role: 'user',
      content,
    });
    await this.messageRepository.save(userMessage);

    let completion: OpenAI.Chat.Completions.ChatCompletion;
    try {
      completion = await this.openai.chat.completions.create({
        model,
        messages,
        max_tokens: this.MAX_COMPLETION_TOKENS,
        temperature: 0.7,
      });
    } catch (error) {
      await this.walletService.releaseAiCreditReservation({
        userId,
        reservedToman: reservation.reservedToman,
        reservationTxId: reservation.reservationTxId,
        description: 'بازگشت رزرو AI به‌خاطر خطای سرویس مدل',
      });
      throw this.toPublicAiException(error, userId, 'chat completion');
    }

    const aiContent = completion.choices[0]?.message?.content || '';
    const promptTokens =
      completion.usage?.prompt_tokens || estimatedPromptTokens;
    const completionTokens = completion.usage?.completion_tokens || 0;
    const providerCostUsd = this.calculateCost(
      model,
      promptTokens,
      completionTokens,
    );
    const costUsd = this.walletService.applyAiMarkup(providerCostUsd);
    const { rate: settledUsdRate, toman: costToman } =
      await this.currencyService.convertUsd(costUsd);

    let settlement: {
      aiCreditBalance: number;
      chargedToman: number;
      reservationTxId?: string;
      undercharged?: boolean;
    };
    try {
      settlement = await this.walletService.settleAiCreditReservation({
        userId,
        reservedToman: reservation.reservedToman,
        actualToman: costToman,
        reservationTxId: reservation.reservationTxId,
        usdAmount: costUsd,
        usdRate: settledUsdRate || preRate,
        promptTokens,
        completionTokens,
        model,
        description: `مصرف AI مدل ${model}`,
      });
    } catch (error) {
      this.logger.error(
        `AI settle failed user=${userId} reserved=${reservation.reservedToman} actual=${costToman}: ${
          (error as Error).message
        }`,
      );
      // رزرو قبلاً کسر شده؛ برای جلوگیری از قفل شدن اعتبار، آزادش می‌کنیم
      await this.walletService.releaseAiCreditReservation({
        userId,
        reservedToman: reservation.reservedToman,
        reservationTxId: reservation.reservationTxId,
        description: 'بازگشت رزرو AI به‌خاطر خطای تسویه',
      });
      throw error;
    }

    if (settlement.undercharged) {
      this.logger.warn(
        `AI undercharge user=${userId} actual=${costToman} charged=${settlement.chargedToman}`,
      );
    }

    const aiMessage = this.messageRepository.create({
      chatId: chat.id,
      role: 'assistant',
      content: aiContent,
      promptTokens,
      completionTokens,
      cost: costUsd,
      costToman: settlement.chargedToman,
      usdRate: settledUsdRate || preRate,
    });
    await this.messageRepository.save(aiMessage);
    await this.walletService.attachAiUsageReference(
      settlement.reservationTxId || reservation.reservationTxId,
      aiMessage.id,
    );

    chat.totalTokens += promptTokens + completionTokens;
    chat.totalCost = Number((Number(chat.totalCost || 0) + costUsd).toFixed(8));
    chat.title =
      chat.title === 'چت جدید' ? content.substring(0, 50) : chat.title;
    await this.chatRepository.save(chat);

    return {
      message: aiMessage,
      usage: {
        promptTokens,
        completionTokens,
        cost: costUsd,
        costToman: settlement.chargedToman,
        usdRate: settledUsdRate || preRate,
        estimatedToman,
      },
      aiCreditBalance: settlement.aiCreditBalance,
    };
  }

  private async buildContextData(userId: string) {
    try {
      const [customers, orders, products] = await Promise.all([
        this.customerRepository.find({
          where: { userId },
          take: this.MAX_CONTEXT_ITEMS,
          order: { createdAt: 'DESC' },
        }),
        this.orderRepository.find({
          where: { userId },
          take: this.MAX_CONTEXT_ITEMS,
          order: { dateCreated: 'DESC' },
        }),
        this.productRepository.find({
          where: { userId },
          take: this.MAX_CONTEXT_ITEMS,
          order: { totalSales: 'DESC' },
        }),
      ]);

      return {
        customers: this.capPayload(customers),
        orders: this.capPayload(orders),
        products: this.capPayload(products),
      };
    } catch {
      return { customers: [], orders: [], products: [] };
    }
  }

  async getDailySuggestion(userId: string): Promise<{
    suggestions: Array<{
      title: string;
      description: string;
      stats: {
        totalCustomers: number;
        smsCost: number;
        adsCost: number;
        conversionRate: number;
      };
      customers: Array<{
        id: string;
        name: string;
        phone: string;
        lastPurchaseDate: string;
        totalPurchases: number;
        lastPurchaseAmount: number;
      }>;
      rawSuggestion: string;
    }>;
    usdRate: number;
    generatedAt: string;
  }> {
    const suggestionDate = this.getTehranDateKey();
    const cached = await this.dailySuggestionRepository.findOne({
      where: { userId, suggestionDate },
    });
    if (cached) {
      return cached.payload as Awaited<
        ReturnType<AiService['getDailySuggestion']>
      >;
    }
    if (!process.env.AI_API_KEY) {
      throw new ServiceUnavailableException('سرویس هوش مصنوعی فعال نیست');
    }

    const inFlightKey = `${userId}:${suggestionDate}`;
    const inFlight = this.dailySuggestionIdempotency.get(inFlightKey);
    if (inFlight) return inFlight;

    const operation = this.getOrCreateDailySuggestion(userId, suggestionDate);
    this.dailySuggestionIdempotency.set(inFlightKey, operation);
    try {
      return await operation;
    } finally {
      this.dailySuggestionIdempotency.delete(inFlightKey);
    }
  }

  private async getOrCreateDailySuggestion(
    userId: string,
    suggestionDate: string,
  ) {
    try {
      return await this.generateAndCacheDailySuggestion(userId, suggestionDate);
    } catch (error: any) {
      if (error?.code !== '23505') throw error;
      const generated = await this.dailySuggestionRepository.findOne({
        where: { userId, suggestionDate },
      });
      if (generated) {
        return generated.payload as Awaited<
          ReturnType<AiService['getDailySuggestion']>
        >;
      }
      throw error;
    }
  }

  private getTehranDateKey(): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }

  private async generateAndCacheDailySuggestion(
    userId: string,
    suggestionDate: string,
  ): Promise<Awaited<ReturnType<AiService['getDailySuggestion']>>> {
    const usdRate = await this.currencyService.getUsdToTomanRate();

    // جمع‌آوری داده‌های خلاصه
    const [customers, orders, products] = await Promise.all([
      this.customerRepository.find({
        where: { userId, isActive: true },
        order: { lastOrderAt: 'DESC' },
        take: this.MAX_DAILY_SUGGESTION_CUSTOMERS,
      }),
      this.orderRepository.find({
        where: { userId, status: OrderStatus.COMPLETED },
        order: { dateCreated: 'DESC' },
        take: this.MAX_DAILY_SUGGESTION_ORDERS,
      }),
      this.productRepository.find({
        where: { userId },
        order: { totalSales: 'DESC' },
        take: this.MAX_DAILY_SUGGESTION_PRODUCTS,
      }),
    ]);

    const totalCustomers = customers.length;
    const totalOrders = orders.length;
    const avgOrderValue = orders.length
      ? orders.reduce((s, o) => s + Number(o.total), 0) / orders.length
      : 0;

    // فقط فیلدهای ضروری برای کاهش توکن
    const customerSummary = customers.map((c) => ({
      id: c.id,
      n: `${c.firstName} ${c.lastName}`.trim() || 'ناشناس',
      ph: c.phone,
      j: c.joinedAt ? new Date(c.joinedAt).toLocaleDateString('fa-IR') : null,
      lo: c.lastOrderAt
        ? new Date(c.lastOrderAt).toLocaleDateString('fa-IR')
        : null,
      oc: c.orderCount,
      ts: Math.round(Number(c.totalSpent)),
      lt: c.loyaltyTier,
    }));

    const productSummary = products.map((p) => ({
      n: p.name,
      s: p.totalSales,
      p: Math.round(Number(p.price || 0)),
    }));

    const recentOrders = orders.slice(0, 15).map((o) => ({
      t: Math.round(Number(o.total)),
      d: new Date(o.dateCreated).toLocaleDateString('fa-IR'),
    }));

    // تاریخ امروز
    const today = new Date().toLocaleDateString('fa-IR');
    const yesterday = new Date(Date.now() - 86400000).toLocaleDateString(
      'fa-IR',
    );

    const systemPrompt = `مشاور بازاریابی هستی. بر اساس داده‌های زیر ۳ راهکار فروش پیشنهاد بده.

آمار: مشتریان=${totalCustomers}، سفارشات=${totalOrders}، میانگین=${Math.round(avgOrderValue)}ت، دلار=${usdRate}ت، تاریخ=${today}
مشتریان: ${JSON.stringify(customerSummary)}
محصولات: ${JSON.stringify(productSummary)}
سفارشات اخیر: ${JSON.stringify(recentOrders)}

JSON بده (بدون متن اضافه):
{"suggestions":[{"title":"...","description":"...","estimatedConversionRate":20,"smsCostPerMessage":150,"adsBudgetSuggestion":2000000,"targetCustomerIds":["id1"],"actionPlan":"..."},{"title":"...","description":"...","estimatedConversionRate":15,"smsCostPerMessage":150,"adsBudgetSuggestion":1500000,"targetCustomerIds":["id2"],"actionPlan":"..."},{"title":"...","description":"...","estimatedConversionRate":25,"smsCostPerMessage":150,"adsBudgetSuggestion":3000000,"targetCustomerIds":["id3"],"actionPlan":"..."}]}`;

    const model = process.env.AI_DEFAULT_MODEL || 'gpt-4.1-mini';
    const dailyMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] =
      [{ role: 'user', content: systemPrompt }];
    const estimatedPromptTokens = this.estimatePromptTokens(dailyMessages);
    const estimatedProviderUsd = this.calculateCost(
      model,
      estimatedPromptTokens,
      this.MAX_DAILY_SUGGESTION_COMPLETION_TOKENS,
    );
    const estimatedUsd = this.walletService.applyAiMarkup(estimatedProviderUsd);
    const { rate: preRate, toman: estimatedToman } =
      await this.currencyService.convertUsd(estimatedUsd);
    const reservation = await this.walletService.reserveAiCredit({
      userId,
      amountToman: estimatedToman,
      usdAmount: estimatedUsd,
      usdRate: preRate,
      model,
      description: `رزرو سقف مصرف پیشنهاد روزانه AI مدل ${model}`,
    });

    let completion: OpenAI.Chat.Completions.ChatCompletion;
    try {
      completion = await this.openai.chat.completions.create({
        model,
        messages: dailyMessages,
        max_tokens: this.MAX_DAILY_SUGGESTION_COMPLETION_TOKENS,
        temperature: 0.3,
        response_format: { type: 'json_object' },
      });
    } catch (err: any) {
      await this.walletService.releaseAiCreditReservation({
        userId,
        reservedToman: reservation.reservedToman,
        reservationTxId: reservation.reservationTxId,
        description: 'بازگشت رزرو پیشنهاد روزانه به‌خاطر خطای سرویس مدل',
      });
      throw this.toPublicAiException(err, userId, 'daily suggestion');
    }

    try {
      const content = completion.choices[0]?.message?.content;
      if (!content?.trim()) {
        throw new ServiceUnavailableException(
          'سرویس هوش مصنوعی پیشنهادی تولید نکرد',
        );
      }

      const parsed: unknown = JSON.parse(content);
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !Array.isArray((parsed as { suggestions?: unknown }).suggestions) ||
        (parsed as { suggestions: unknown[] }).suggestions.length === 0
      ) {
        throw new ServiceUnavailableException(
          'پاسخ سرویس هوش مصنوعی معتبر نیست',
        );
      }

      const promptTokens =
        completion.usage?.prompt_tokens || estimatedPromptTokens;
      const completionTokens = completion.usage?.completion_tokens || 0;
      const providerCostUsd = this.calculateCost(
        model,
        promptTokens,
        completionTokens,
      );
      const costUsd = this.walletService.applyAiMarkup(providerCostUsd);
      const { rate: settledUsdRate, toman: costToman } =
        await this.currencyService.convertUsd(costUsd);

      await this.walletService.settleAiCreditReservation({
        userId,
        reservedToman: reservation.reservedToman,
        actualToman: costToman,
        reservationTxId: reservation.reservationTxId,
        usdAmount: costUsd,
        usdRate: settledUsdRate || preRate,
        promptTokens,
        completionTokens,
        model,
        description: `مصرف پیشنهاد روزانه AI مدل ${model}`,
      });

      const rawSuggestions: any[] = (parsed as { suggestions: any[] })
        .suggestions;
      const buildSuggestion = (s: any, fallbackSlice: [number, number]) => {
        const targetIds: string[] = s.targetCustomerIds || [];
        const targetCustomers = customers
          .filter((c) =>
            targetIds.length > 0 ? targetIds.includes(c.id) : c.orderCount > 0,
          )
          .slice(fallbackSlice[0], fallbackSlice[1]);

        const finalCustomers = targetCustomers.map((c) => ({
          id: c.id,
          name: `${c.firstName} ${c.lastName}`.trim() || 'ناشناس',
          phone: c.phone || '',
          lastPurchaseDate: c.lastOrderAt
            ? new Date(c.lastOrderAt).toLocaleDateString('fa-IR')
            : yesterday,
          totalPurchases: c.orderCount,
          lastPurchaseAmount: Number(c.totalSpent),
        }));

        const smsCost = finalCustomers.length * (s.smsCostPerMessage || 150);

        return {
          title: s.title || 'راهکار روزانه',
          description: s.description || '',
          stats: {
            totalCustomers: finalCustomers.length,
            smsCost,
            adsCost: s.adsBudgetSuggestion || 2000000,
            conversionRate: s.estimatedConversionRate || 20,
          },
          customers: finalCustomers,
          rawSuggestion: s.actionPlan || '',
        };
      };

      const suggestions = rawSuggestions
        .slice(0, 3)
        .map((s, i) => buildSuggestion(s, [i * 10, i * 10 + 30]));

      // اگه AI کمتر از ۳ راهکار داد، با داده‌های پایه پر می‌کنیم
      while (suggestions.length < 3) {
        suggestions.push({
          title: `راهکار ${suggestions.length + 1}`,
          description: 'بر اساس تحلیل داده‌های فروش',
          stats: {
            totalCustomers: 0,
            smsCost: 0,
            adsCost: 0,
            conversionRate: 0,
          },
          customers: [],
          rawSuggestion: '',
        });
      }

      return this.saveDailySuggestion(userId, suggestionDate, {
        suggestions,
        usdRate: settledUsdRate || preRate || usdRate,
        generatedAt: new Date().toISOString(),
      });
    } catch (error) {
      this.logger.error(
        `Daily suggestion failed user=${userId}: ${(error as Error).message}`,
      );
      await this.walletService.releaseAiCreditReservation({
        userId,
        reservedToman: reservation.reservedToman,
        reservationTxId: reservation.reservationTxId,
        description: 'بازگشت رزرو پیشنهاد روزانه به‌خاطر پاسخ یا تسویه نامعتبر',
      });
      throw error;
    }
  }

  private async saveDailySuggestion(
    userId: string,
    suggestionDate: string,
    payload: Awaited<ReturnType<AiService['getDailySuggestion']>>,
  ): Promise<Awaited<ReturnType<AiService['getDailySuggestion']>>> {
    await this.dailySuggestionRepository.upsert(
      { userId, suggestionDate, payload },
      ['userId', 'suggestionDate'],
    );
    return payload;
  }

  private buildFallbackSuggestions(
    customers: Customer[],
    usdRate: number,
    yesterday: string,
  ) {
    const now = new Date();
    const ninetyDaysAgo = new Date(now.getTime() - 90 * 86400000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);

    // سگمنت ۱: مشتریانی که ۹۰+ روزه خرید نکردن (خاموش)
    const dormant = customers
      .filter(
        (c) =>
          c.lastOrderAt &&
          new Date(c.lastOrderAt) < ninetyDaysAgo &&
          c.orderCount > 0,
      )
      .slice(0, 20);

    // سگمنت ۲: مشتریان پرخرید (بالای میانگین)
    const avgSpent = customers.length
      ? customers.reduce((s, c) => s + Number(c.totalSpent), 0) /
        customers.length
      : 0;
    const highValue = customers
      .filter((c) => Number(c.totalSpent) > avgSpent * 1.5)
      .slice(0, 20);

    // سگمنت ۳: مشتریان جدید (کمتر از ۳۰ روز)
    const newCustomers = customers
      .filter((c) => c.joinedAt && new Date(c.joinedAt) > thirtyDaysAgo)
      .slice(0, 20);

    const toCustomer = (c: Customer) => ({
      id: c.id,
      name: `${c.firstName} ${c.lastName}`.trim() || 'ناشناس',
      phone: c.phone || '',
      lastPurchaseDate: c.lastOrderAt
        ? new Date(c.lastOrderAt).toLocaleDateString('fa-IR')
        : yesterday,
      totalPurchases: c.orderCount,
      lastPurchaseAmount: Number(c.totalSpent),
    });

    return {
      suggestions: [
        {
          title: 'بازگردانی مشتریان خاموش',
          description: `${dormant.length} مشتری بیش از ۹۰ روز خریدی نداشتند — ارسال کد تخفیف ویژه بازگشت`,
          stats: {
            totalCustomers: dormant.length,
            smsCost: dormant.length * 150,
            adsCost: 2000000,
            conversionRate: 18,
          },
          customers: dormant.map(toCustomer),
          rawSuggestion:
            'یک کد تخفیف ۱۵٪ برای خرید بعدی ارسال کنید. پیام: "دلمان برایتان تنگ شده! با کد RETURN15 از ۱۵٪ تخفیف بهره‌مند شوید"',
        },
        {
          title: 'تقدیر از مشتریان پرارزش',
          description: `${highValue.length} مشتری VIP — ارسال پیام تشکر و پیشنهاد محصول ویژه`,
          stats: {
            totalCustomers: highValue.length,
            smsCost: highValue.length * 150,
            adsCost: 1500000,
            conversionRate: 32,
          },
          customers: highValue.map(toCustomer),
          rawSuggestion:
            'به مشتریان پرخرید پیام شخصی‌سازی‌شده ارسال کنید و محصولات جدید یا پیشنهاد ویژه VIP بفرستید',
        },
        {
          title: 'خوش‌آمدگویی به مشتریان جدید',
          description: `${newCustomers.length} مشتری جدید در ۳۰ روز گذشته — آشنایی با خدمات و ایجاد وفاداری اولیه`,
          stats: {
            totalCustomers: newCustomers.length,
            smsCost: newCustomers.length * 150,
            adsCost: 1000000,
            conversionRate: 25,
          },
          customers: newCustomers.map(toCustomer),
          rawSuggestion:
            'پیام خوش‌آمدگویی همراه با راهنمای خدمات و یک کد تخفیف اولین خرید بعدی ارسال کنید',
        },
      ],
      usdRate,
      generatedAt: new Date().toISOString(),
    };
  }

  /** تخمین محافظه‌کارانه توکن ورودی قبل از پاسخ provider */
  private estimatePromptTokens(
    messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  ): number {
    const chars = messages.reduce((sum, msg) => {
      const content =
        typeof msg.content === 'string'
          ? msg.content
          : JSON.stringify(msg.content ?? '');
      return sum + content.length;
    }, 0);
    // برای فارسی حدوداً ۲ کاراکتر ≈ ۱ توکن؛ با ضریب محافظه‌کارانه ۱.۲۵
    return Math.max(1, Math.ceil((chars / 2) * 1.25));
  }

  /**
   * قیمت‌گذاری دلاری به ازای ۱M توکن (USD).
   * خروجی معمولاً گران‌تر از ورودی است.
   */
  private calculateCost(
    model: string,
    promptTokens: number,
    completionTokens: number,
  ): number {
    const pricing: Record<string, { input: number; output: number }> = {
      'gpt-4.1-mini': { input: 0.4, output: 1.6 },
      'gpt-4.1': { input: 2.0, output: 8.0 },
      'gpt-4o': { input: 2.5, output: 10.0 },
      'gpt-4o-mini': { input: 0.15, output: 0.6 },
      'mistral-large': { input: 2.0, output: 6.0 },
    };

    const p = pricing[model] || { input: 0.5, output: 1.5 };
    const inputCost = (promptTokens / 1_000_000) * p.input;
    const outputCost = (completionTokens / 1_000_000) * p.output;
    // ۸ رقم اعشار دلاری؛ تبدیل نهایی به تومان با ceil انجام می‌شود
    return Math.round((inputCost + outputCost) * 100_000_000) / 100_000_000;
  }

  private capPayload<T>(rows: T[]): T[] {
    return JSON.parse(
      JSON.stringify(rows, (_key, value) =>
        typeof value === 'string'
          ? value.slice(0, this.MAX_CONTEXT_FIELD_LENGTH)
          : value,
      ),
    ) as T[];
  }

  private toPublicAiException(
    error: unknown,
    userId: string,
    operation: string,
  ): ServiceUnavailableException | BadRequestException {
    const technical = error as any;
    const status = Number(
      technical?.status ||
        technical?.statusCode ||
        technical?.response?.status ||
        0,
    );
    const code = String(technical?.code || technical?.error?.code || '');
    const message = String(technical?.message || '');
    this.logger.error(
      `AI provider error operation=${operation} user=${userId} status=${status} code=${code}: ${message}`,
      technical?.stack,
    );
    if (status === 429 || /rate.?limit|quota/i.test(`${code} ${message}`)) {
      return new ServiceUnavailableException(
        'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.',
      );
    }
    if (/insufficient|balance|credit/i.test(`${code} ${message}`)) {
      return new BadRequestException('اعتبار هوش مصنوعی کافی نیست.');
    }
    return new ServiceUnavailableException(
      'سرویس هوش مصنوعی موقتاً در دسترس نیست. لطفاً دوباره تلاش کنید.',
    );
  }
}
