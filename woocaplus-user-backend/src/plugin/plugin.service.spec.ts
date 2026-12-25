import { PluginService } from './plugin.service';
import * as crypto from 'crypto';
import { of } from 'rxjs';

describe('PluginService', () => {
  it('exposes the service contract without constructing external clients', () => {
    const service = Object.create(PluginService.prototype) as PluginService;
    expect(service).toBeDefined();
    expect(typeof service.verifyToken).toBe('function');
  });

  it('never reports connected while a site is waiting for handshake completion', async () => {
    const service = Object.create(PluginService.prototype);
    service.siteKeysRepository = {
      findOne: jest.fn().mockResolvedValueOnce({ domain: 'shop.test' }),
    };
    service.getActiveToken = jest.fn();

    await expect(service.checkSiteConnection('tenant-1')).resolves.toEqual({
      connected: false,
      state: 'waiting_for_completion',
      siteUrl: 'shop.test',
      message:
        'دامنه ثبت شده است، اما اتصال خودکار هنوز کامل نشده؛ بررسی مجدد را اجرا کنید.',
    });
    expect(service.getActiveToken).not.toHaveBeenCalled();
  });

  it('maps an authenticated plugin probe to the single connected state', async () => {
    const service = Object.create(PluginService.prototype);
    service.siteKeysRepository = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ domain: 'shop.test' }),
    };
    service.getActiveToken = jest.fn().mockResolvedValue({ token: 'token' });
    service.probeWordPressPlugin = jest.fn().mockResolvedValue({
      connected: true,
      state: 'connection_error',
      message: '',
    });

    await expect(service.checkSiteConnection('tenant-1')).resolves.toEqual({
      connected: true,
      state: 'connected',
      siteUrl: 'shop.test',
      message: 'اتصال برقرار است',
    });
  });

  it.each([
    ['plugin_not_installed', 'افزونه باشگاه روی سایت نصب نیست.'],
    ['plugin_inactive', 'افزونه روی سایت در دسترس نیست یا غیرفعال شده است.'],
    ['authentication_failed', 'اعتبار اتصال افزونه تأیید نشد.'],
    ['connection_error', 'امکان ارتباط با سایت برای بررسی اتصال وجود ندارد.'],
  ] as const)(
    'passes the %s state through without declaring a connection',
    async (state, message) => {
      const service = Object.create(PluginService.prototype);
      service.siteKeysRepository = {
        findOne: jest
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({ domain: 'shop.test' }),
      };
      service.getActiveToken = jest.fn().mockResolvedValue({ token: 'token' });
      service.probeWordPressPlugin = jest.fn().mockResolvedValue({
        connected: false,
        state,
        message,
      });

      await expect(service.checkSiteConnection('tenant-1')).resolves.toEqual({
        connected: false,
        state,
        siteUrl: 'shop.test',
        message,
      });
    },
  );

  it('reports a verified site with no active token as authentication_failed', async () => {
    const service = Object.create(PluginService.prototype);
    service.siteKeysRepository = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ domain: 'shop.test' }),
    };
    service.getActiveToken = jest.fn().mockResolvedValue(null);

    await expect(
      service.checkSiteConnection('tenant-1'),
    ).resolves.toMatchObject({
      connected: false,
      state: 'authentication_failed',
      siteUrl: 'shop.test',
    });
  });

  it('rejects an unauthenticated site bootstrap without the panel-issued pairing code', async () => {
    const service = Object.create(PluginService.prototype);
    service.siteKeysRepository = {
      findOne: jest.fn().mockResolvedValue({
        userId: 'tenant-a',
        domain: 'https://shop.test',
        pairingCodeHash: crypto
          .createHash('sha256')
          .update('valid-code')
          .digest('hex'),
        pairingCodeExpiresAt: new Date(Date.now() + 60_000),
      }),
    };
    service.normalizeUrl = jest.fn().mockReturnValue('https://shop.test');
    service.getOrCreateToken = jest.fn();

    await expect(
      service.connectSiteByDomain('https://shop.test', 'wrong-code'),
    ).rejects.toThrow('کد اتصال نامعتبر یا منقضی شده است');
    expect(service.getOrCreateToken).not.toHaveBeenCalled();
  });

  it('consumes a valid pairing code before issuing a site-bound token', async () => {
    const service = Object.create(PluginService.prototype);
    const siteKey = {
      userId: 'tenant-a',
      domain: 'https://shop.test',
      verified: false,
      pairingCodeHash: crypto
        .createHash('sha256')
        .update('valid-code')
        .digest('hex'),
      pairingCodeExpiresAt: new Date(Date.now() + 60_000),
    };
    service.siteKeysRepository = {
      findOne: jest.fn().mockResolvedValue(siteKey),
      save: jest.fn(),
    };
    service.normalizeUrl = jest.fn().mockReturnValue('https://shop.test');
    service.getOrCreateToken = jest
      .fn()
      .mockResolvedValue({ token: 'issued-token' });

    await expect(
      service.connectSiteByDomain('https://shop.test', 'valid-code'),
    ).resolves.toMatchObject({
      success: true,
      token: 'issued-token',
    });
    expect(siteKey.pairingCodeHash).toBeNull();
    expect(siteKey.pairingCodeExpiresAt).toBeNull();
    expect(service.siteKeysRepository.save).toHaveBeenCalledWith(siteKey);
  });

  it('persists a confirmed panel-created customer before reporting success', async () => {
    const service = Object.create(PluginService.prototype);
    const save = jest.fn().mockResolvedValue({ id: 'crm-customer-1' });
    service.apiTokenRepository = {
      findOne: jest.fn().mockResolvedValue({
        token: 'site-token',
        siteUrl: 'shop.test',
      }),
    };
    service.customerRepository = {
      findOne: jest.fn().mockResolvedValue(null),
      save,
    };
    service.httpService = {
      post: jest.fn().mockReturnValue(
        of({
          status: 201,
          data: {
            success: true,
            data: {
              id: 73,
              wp_user_id: 73,
              full_name: 'علی احمدی',
              first_name: 'علی',
              last_name: 'احمدی',
              phone: '09121234567',
              email: '',
              date_created: '2026-08-04 12:00:00',
            },
          },
        }),
      ),
    };
    service.buildWordPressCandidates = jest
      .fn()
      .mockReturnValue(['https://shop.test']);
    service.createHttpsAgent = jest.fn();
    service.logger = { log: jest.fn(), warn: jest.fn() };

    await expect(
      service.createCustomerFromPanel('tenant-a', {
        full_name: 'علی احمدی',
        mobile: '09121234567',
        password: 'password',
      }),
    ).resolves.toMatchObject({
      success: true,
      data: { id: 'crm-customer-1' },
    });

    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'tenant-a',
        wpCustomerId: 73,
        wpUserId: 73,
        phone: '09121234567',
        email: null,
        isMember: false,
        storageType: 'woocommerce',
      }),
    );
  });

  it('calculates tenant-scoped dashboard metrics from authoritative customer and order aggregates', async () => {
    const service = Object.create(PluginService.prototype);
    const aggregate = (result: any) => {
      const builder: any = {};
      for (const method of [
        'select',
        'addSelect',
        'where',
        'setParameter',
        'setParameters',
      ]) {
        builder[method] = jest.fn().mockReturnValue(builder);
      }
      builder.getRawOne = jest.fn().mockResolvedValue(result);
      return builder;
    };
    service.customerRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(
        aggregate({
          totalCustomers: '12',
          ordinaryCustomers: '7',
          clubMembers: '5',
          totalPoints: '1250',
          usablePoints: '900',
          walletBalance: '150000.50',
          customersThisMonth: '4',
          customersPreviousMonth: '2',
        }),
      ),
    };
    service.orderRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(
        aggregate({
          totalOrders: '10',
          successfulOrders: '8',
          cancelledOrders: '2',
          ordersThisMonth: '3',
          ordersPreviousMonth: '6',
          totalRevenue: '800000.49',
          revenueThisMonth: '200000',
          revenuePreviousMonth: '100000',
          couponDiscountTotal: '35000.5',
        }),
      ),
      count: jest.fn().mockResolvedValue(1),
    };
    service.productRepository = { count: jest.fn().mockResolvedValue(4) };

    await expect(service.getStats('tenant-a')).resolves.toEqual({
      success: true,
      data: {
        total_customers: 12,
        ordinary_customers: 7,
        club_members: 5,
        total_orders: 10,
        total_products: 4,
        total_revenue: 800000,
        orders_today: 1,
        orders_this_month: 3,
        customer_growth_percent: 100,
        order_growth_percent: -50,
        monthly_order_growth_percent: -50,
        revenue_growth_percent: 100,
        average_order_value: 100000,
        cancellation_rate: 20,
        total_points: 1250,
        usable_points: 900,
        wallet_balance: 150001,
        coupon_discount_total: 35001,
      },
    });
    expect(service.customerRepository.createQueryBuilder).toHaveBeenCalledWith(
      'customer',
    );
    expect(service.orderRepository.createQueryBuilder).toHaveBeenCalledWith(
      'synced_order',
    );
  });
});
