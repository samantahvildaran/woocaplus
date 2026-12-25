import { OperationalSyncService } from './operational-sync.service';

/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-return */
describe('OperationalSyncService contract normalization', () => {
  const service = Object.create(
    OperationalSyncService.prototype,
  ) as OperationalSyncService;
  const mapRow = (entity: string, row: Record<string, unknown>) =>
    (service as any).mapRow(entity, 'tenant-a', row, new Date('2026-01-02Z'));

  it('keeps tenant identity and normalizes money without binary floats', () => {
    const order = mapRow('orders', {
      id: 42,
      status: 'completed',
      total: '9007199254740993.126',
      discount: '0.005',
      shipping: '12',
      dateCreated: '2026-01-01T00:00:00Z',
      source_updated_at: '2026-01-01T01:00:00Z',
    });

    expect(order).toMatchObject({
      userId: 'tenant-a',
      wpOrderId: 42,
      total: '9007199254740993.13',
      discount: '0.01',
      shipping: '12.00',
    });
  });

  it('rejects malformed source timestamps before checkpoint advancement', () => {
    expect(() =>
      mapRow('products', {
        id: 1,
        name: 'bad row',
        source_updated_at: 'not-a-date',
      }),
    ).toThrow('Invalid products source_updated_at');
  });

  it('maps the same source id independently for each tenant', () => {
    const row = {
      id: 7,
      name: 'product',
      source_updated_at: '2026-01-01T00:00:00Z',
    };
    const first = mapRow('products', row);
    const second = (service as any).mapRow(
      'products',
      'tenant-b',
      row,
      new Date('2026-01-02Z'),
    );
    expect(first.wpProductId).toBe(second.wpProductId);
    expect(first.userId).not.toBe(second.userId);
  });

  it('tolerates empty, comma, and Persian money formats from WooCommerce', () => {
    const decimal = (value: unknown) => (service as any).decimal(value);
    expect(decimal('')).toBe('0.00');
    expect(decimal(null)).toBe('0.00');
    expect(decimal('1,234.50')).toBe('1234.50');
    expect(decimal('1.234,5')).toBe('1234.50');
    expect(decimal('۱۲۳۴.۵۶')).toBe('1234.56');
    expect(decimal('abc')).toBe('0.00');
  });
});
