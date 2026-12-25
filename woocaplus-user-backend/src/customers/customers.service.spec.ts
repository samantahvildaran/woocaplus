import { CustomersService } from './customers.service';

function queryBuilder() {
  const qb: any = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
  };
  return qb;
}

describe('CustomersService list scoping and filters', () => {
  const userId = 'tenant-a';
  let qb: any;
  let service: CustomersService;

  beforeEach(() => {
    qb = queryBuilder();
    service = new CustomersService(
      { createQueryBuilder: jest.fn().mockReturnValue(qb) } as any,
      {} as any,
    );
  });

  it('uses persisted membership rather than purchase history for club lists', async () => {
    await service.getCustomers(userId, { clubOnly: true });
    expect(qb.where).toHaveBeenCalledWith('customer.userId = :userId', {
      userId,
    });
    expect(qb.andWhere).toHaveBeenCalledWith('customer.isMember = true');
  });

  it('normalizes Persian mobile input and searches real member codes', async () => {
    await service.getCustomers(userId, {
      mobile: '۰۹۱۲ ۱۲۳ ۴۵۶۷',
      q: 'club-22',
    });
    expect(qb.andWhere).toHaveBeenCalledWith(
      "LOWER(COALESCE(customer.phone, '')) LIKE :mobile",
      { mobile: '%09121234567%' },
    );
    expect(
      qb.andWhere.mock.calls.some(([sql]) =>
        String(sql).includes('customer.memberCode'),
      ),
    ).toBe(true);
  });

  it('filters inactive records from persisted active state', async () => {
    await service.getCustomers(userId, { status: 'غیرفعال' });
    expect(qb.andWhere).toHaveBeenCalledWith('customer.isActive = false');
  });

  it('counts every membership category within the requesting tenant only', async () => {
    const count = jest
      .fn()
      .mockResolvedValueOnce(9)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(6)
      .mockResolvedValueOnce(8)
      .mockResolvedValueOnce(1);
    service = new CustomersService({ count } as any, {} as any);
    await expect(service.getCustomerSummary(userId)).resolves.toEqual({
      success: true,
      data: { total: 9, members: 3, ordinaryUsers: 6, active: 8, inactive: 1 },
    });
    expect(count).toHaveBeenCalledWith({ where: { userId, isMember: true } });
    expect(count).toHaveBeenCalledWith({ where: { userId, isMember: false } });
  });

  it('uses database pagination rather than truncating matching members', async () => {
    await service.getCustomers(userId, { page: 3, limit: 25, clubOnly: true });
    expect(qb.skip).toHaveBeenCalledWith(50);
    expect(qb.take).toHaveBeenCalledWith(25);
  });
});
