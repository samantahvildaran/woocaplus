import { BadRequestException } from '@nestjs/common';
import { ClubAnalyticsService } from './club-analytics.service';

describe('ClubAnalyticsService sales reports', () => {
  const query = jest.fn();
  const repository = {
    query,
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
  } as any;
  const service = new ClubAnalyticsService(
    repository,
    repository,
    repository,
    repository,
    repository,
    repository,
    repository,
    repository,
    repository,
    repository,
    repository,
    repository,
  );

  beforeEach(() => {
    query.mockReset();
    repository.find.mockReset();
  });

  it('uses the tenant-owned product catalogue for top products', async () => {
    query
      .mockResolvedValueOnce([
        {
          wpProductId: 42,
          productName: 'کالای همین فروشگاه',
          qty: 3,
          amount: '150000',
          averageUnitValue: '50000',
          firstSoldAt: new Date(),
        },
      ])
      .mockResolvedValueOnce([{}]);

    const result = await service.salesByProduct('tenant-yazd', {
      from: '2026-08-01T00:00:00.000Z',
      to: '2026-08-02T00:00:00.000Z',
    });

    expect(result.items).toHaveLength(1);
    const [sql, params] = query.mock.calls[0];
    expect(sql).toContain('INNER JOIN products p');
    expect(sql).toContain('p."userId" = oli."userId"');
    expect(sql).toContain('p."wpProductId" = oli."wpProductId"');
    expect(sql).toContain('MAX(p.name) AS "productName"');
    expect(sql).toContain('SUM(oli.quantity)::int AS qty');
    expect(sql).toContain('"averageUnitValue"');
    expect(sql).toContain('"wpProductId" ASC');
    expect(params[0]).toBe('tenant-yazd');
  });

  it('rejects an inverted report date range before querying', async () => {
    await expect(
      service.salesByProduct('tenant-yazd', {
        from: '2026-08-02T00:00:00.000Z',
        to: '2026-08-01T00:00:00.000Z',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(query).not.toHaveBeenCalled();
  });

  it('rejects an arbitrary campaign status instead of allowing it to apply', async () => {
    await expect(
      service.createCampaign('tenant-yazd', {
        title: 'نامعتبر',
        startAt: '2026-08-01T00:00:00.000Z',
        endAt: '2026-08-02T00:00:00.000Z',
        status: 'inactive' as any,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('returns only an active campaign inside its scheduled window to the plugin', async () => {
    repository.find.mockResolvedValue([
      {
        id: 'campaign-a',
        title: 'فعال',
        type: 'promotion',
        status: 'active',
        startAt: new Date(Date.now() - 60_000),
        endAt: new Date(Date.now() + 60_000),
        metadata: {},
        description: null,
        updatedAt: new Date(),
      },
    ]);
    const result = await service.listActiveCampaignsForPlugin('tenant-yazd');
    expect(result.campaigns).toHaveLength(1);
    expect(repository.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'tenant-yazd', status: 'active' },
      }),
    );
  });

  it('uses the same tenant-owned product source in the sales summary', async () => {
    query
      .mockResolvedValueOnce([
        { revenue: '100000', orders: 1, cancelled: 0, refunded: 0 },
      ])
      .mockResolvedValueOnce([{ revenue: '0', orders: 0 }])
      .mockResolvedValueOnce([{ status: 'completed', cnt: 1 }])
      .mockResolvedValueOnce([
        { id: 42, name: 'کالای همین فروشگاه', sales: '100000' },
      ]);

    const result = await service.salesSummary('tenant-yazd', {
      from: '2026-08-01T00:00:00.000Z',
      to: '2026-08-02T00:00:00.000Z',
    });

    expect(result.topProducts).toEqual([
      expect.objectContaining({
        id: '42',
        name: 'کالای همین فروشگاه',
        sales: 100000,
      }),
    ]);
    expect(result.kpi).toEqual(
      expect.objectContaining({
        totalSales: 100000,
        ordersCount: 1,
        averageOrderValue: 100000,
      }),
    );
    const [sql, params] = query.mock.calls[3];
    expect(sql).toContain('INNER JOIN products p');
    expect(sql).toContain('p."userId" = oli."userId"');
    expect(sql).toContain('MAX(p.name) AS name');
    expect(params[0]).toBe('tenant-yazd');
  });

  it('keeps cancelled and refunded orders out of sales totals but reports their status', async () => {
    query
      .mockResolvedValueOnce([
        { revenue: '250000', orders: 2, cancelled: 0, refunded: 0 },
      ])
      .mockResolvedValueOnce([{ revenue: '0', orders: 0 }])
      .mockResolvedValueOnce([
        { status: 'completed', cnt: 1 },
        { status: 'processing', cnt: 1 },
        { status: 'cancelled', cnt: 2 },
        { status: 'refunded', cnt: 1 },
      ])
      .mockResolvedValueOnce([]);

    const result = await service.salesSummary('tenant-yazd', {
      from: '2026-08-03T00:00:00.000Z',
      to: '2026-08-04T00:00:00.000Z',
    });

    expect(result.kpi).toEqual(
      expect.objectContaining({
        totalSales: 250000,
        ordersCount: 2,
        averageOrderValue: 125000,
        cancelRate: 40,
      }),
    );
    expect(result.orderStatus).toEqual({
      processing: 1,
      shipped: 1,
      cancelled: 2,
      returned: 1,
    });
  });
});
