import { reconcileWalletLedger } from './wallet.service';
import { WalletService } from './wallet.service';

describe('wallet ledger reconciliation', () => {
  it('derives the auditable net balance from credits and debits', () => {
    expect(
      reconcileWalletLedger({
        incoming: 150_000,
        outgoing: 40_000,
        currentBalance: 110_000,
      }),
    ).toEqual({
      incoming: 150_000,
      outgoing: 40_000,
      currentBalance: 110_000,
      ledgerNet: 110_000,
      reconciliationDifference: 0,
    });
  });

  it('exposes an opening-balance variance instead of hiding it', () => {
    expect(
      reconcileWalletLedger({
        incoming: 50_000,
        outgoing: 10_000,
        currentBalance: 75_000,
      }),
    ).toMatchObject({ ledgerNet: 40_000, reconciliationDifference: 35_000 });
  });
});

describe('wallet finance feed', () => {
  function createService() {
    const summary = {
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      setParameter: jest.fn().mockReturnThis(),
      getRawOne: jest
        .fn()
        .mockResolvedValue({ incoming: '100', outgoing: '0' }),
    };
    let noWallet = false;
    const qb = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn((clause: string) => {
        if (clause === '1 = 0') noWallet = true;
        return qb;
      }),
      orderBy: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn(async () =>
        noWallet
          ? [[], 0]
          : [
              [
                {
                  id: 'wallet-a',
                  amount: 100,
                  type: 'charge',
                  status: 'completed',
                  createdAt: new Date('2026-01-02'),
                },
              ],
              1,
            ],
      ),
      clone: jest.fn(() => summary),
    };
    const walletRepo = { createQueryBuilder: jest.fn(() => qb) };
    const campaignGrantRepo = {
      find: jest.fn().mockResolvedValue([
        {
          id: 'grant-a',
          userId: 'tenant-a',
          campaignId: 'campaign-a',
          grantKey: 'grant-key',
          rewardType: 'coupon',
          amount: 200,
          couponCode: 'SAVE20',
          customerExternalId: 'customer-a',
          grantedAt: new Date('2026-01-03'),
        },
      ]),
    };
    const orderRepo = {
      find: jest.fn().mockResolvedValue([
        {
          id: 'order-a',
          userId: 'tenant-a',
          wpOrderId: 99,
          orderNumber: '99',
          total: 500,
          status: 'completed',
          dateCreated: new Date('2026-01-04'),
        },
      ]),
    };
    const users = {
      findById: jest.fn().mockResolvedValue({ walletBalance: 100 }),
    };
    return new WalletService(
      walletRepo as any,
      {} as any,
      {} as any,
      {} as any,
      campaignGrantRepo as any,
      orderRepo as any,
      users as any,
      {} as any,
    );
  }

  it('includes only the authenticated tenant’s reward and order evidence', async () => {
    const result = await createService().getWalletTransactions('tenant-a', {
      page: 1,
      limit: 20,
    });
    expect(result.data.map((row: any) => row.type)).toEqual([
      'order',
      'coupon',
      'charge',
    ]);
    expect(result.summary).toMatchObject({
      incoming: 100,
      currentBalance: 100,
      reconciliationDifference: 0,
    });
  });

  it('filters to coupon evidence without returning wallet or order rows', async () => {
    const result = await createService().getWalletTransactions('tenant-a', {
      type: 'coupon',
      page: 1,
      limit: 20,
    });
    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toMatchObject({
      type: 'coupon',
      transactionId: 'grant-key',
      affectsBalance: false,
    });
  });
});
