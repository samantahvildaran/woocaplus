import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { Customer } from './entities/customer.entity';
import { Order } from './entities/order.entity';
import { normalizeIranMobile } from '../common/utils/iran-mobile.util';

export type GetCustomersOptions = {
  page?: number;
  limit?: number;
  q?: string;
  mobile?: string;
  email?: string;
  level?: string;
  status?: string;
  clubOnly?: boolean;
  sortKey?: string;
  sortDir?: 'asc' | 'desc';
};

export type GetOrdersOptions = {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  sortKey?: string;
  sortDir?: 'asc' | 'desc';
};

@Injectable()
export class CustomersService {
  private readonly logger = new Logger(CustomersService.name);

  constructor(
    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
  ) {}

  async getTotalCustomers(userId: string): Promise<number> {
    return this.customerRepository.count({ where: { userId } });
  }

  async getCustomerSummary(userId: string) {
    const count = (where: Record<string, unknown>) =>
      this.customerRepository.count({ where: { userId, ...where } });

    const [total, members, ordinaryUsers, active, inactive] = await Promise.all(
      [
        count({}),
        count({ isMember: true }),
        count({ isMember: false }),
        count({ isActive: true }),
        count({ isActive: false }),
      ],
    );

    return {
      success: true,
      data: { total, members, ordinaryUsers, active, inactive },
    };
  }

  async getTotalOrders(userId: string): Promise<number> {
    return this.orderRepository.count({ where: { userId } });
  }

  async getTotalRevenue(userId: string): Promise<number> {
    const result = await this.orderRepository
      .createQueryBuilder('order')
      .select('SUM(order.total)', 'sum')
      .where('order.userId = :userId', { userId })
      .getRawOne();

    return Math.round(parseFloat(result?.sum || '0'));
  }

  async getOrdersToday(userId: string): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return this.orderRepository.count({
      where: { userId, dateCreated: MoreThanOrEqual(today) },
    });
  }

  async getOrdersThisMonth(userId: string): Promise<number> {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    return this.orderRepository.count({
      where: { userId, dateCreated: MoreThanOrEqual(startOfMonth) },
    });
  }

  async syncCustomers(userId: string, customers: any[]) {
    let created = 0;
    let updated = 0;

    for (const data of customers) {
      const existing = await this.customerRepository.findOne({
        where: { wpCustomerId: data.wpCustomerId, userId },
      });

      if (existing) {
        await this.customerRepository.update(existing.id, {
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          email: data.email || '',
          phone: data.phone || '',
          totalSpent: Number(data.totalSpent || 0),
          orderCount: Number(data.orderCount || 0),
          lastOrderAt: data.lastOrderAt || undefined,
        });

        updated++;
      } else {
        await this.customerRepository.save({
          wpCustomerId: data.wpCustomerId,
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          email: data.email || '',
          phone: data.phone || '',
          totalSpent: Number(data.totalSpent || 0),
          orderCount: Number(data.orderCount || 0),
          lastOrderAt: data.lastOrderAt || undefined,
          userId,
          user: { id: userId },
        } as any);

        created++;
      }
    }

    this.logger.log(`Sync customers: ${created} created, ${updated} updated`);

    return {
      success: true,
      created,
      updated,
      total: customers.length,
    };
  }

  async syncOrders(userId: string, orders: any[]) {
    let created = 0;
    let updated = 0;

    for (const data of orders) {
      const existing = await this.orderRepository.findOne({
        where: { wpOrderId: data.wpOrderId, userId },
      });

      if (existing) {
        await this.orderRepository.update(existing.id, {
          status: data.status,
          total: Number(data.total || 0),
          discount: Number(data.discount || 0),
          shipping: Number(data.shipping || 0),
          items: data.items || [],
          dateCompleted: data.dateCompleted || undefined,
          wpCustomerId: data.wpCustomerId,
        });

        updated++;
      } else {
        await this.orderRepository.save({
          wpOrderId: data.wpOrderId,
          orderNumber: data.orderNumber || String(data.wpOrderId),
          status: data.status || 'pending',
          total: Number(data.total || 0),
          discount: Number(data.discount || 0),
          shipping: Number(data.shipping || 0),
          currency: data.currency || 'IRT',
          paymentMethod: data.paymentMethod || '',
          items: data.items || [],
          dateCreated: data.dateCreated || new Date(),
          dateCompleted: data.dateCompleted || undefined,
          wpCustomerId: data.wpCustomerId,
          userId,
          user: { id: userId },
        } as any);

        created++;
      }
    }

    await this.updateOrderCustomerIds(userId);

    this.logger.log(`Sync orders: ${created} created, ${updated} updated`);

    return {
      success: true,
      created,
      updated,
      total: orders.length,
    };
  }

  async updateOrderCustomerIds(userId: string) {
    const orders = await this.orderRepository.find({
      where: { userId, customerId: null as any },
    });

    let updated = 0;

    for (const order of orders) {
      if ((order as any).wpCustomerId) {
        const customer = await this.customerRepository.findOne({
          where: {
            wpCustomerId: (order as any).wpCustomerId,
            userId,
          },
        });

        if (customer) {
          await this.orderRepository.update(order.id, {
            customerId: customer.id,
          });

          updated++;
        }
      }
    }

    if (updated > 0) {
      this.logger.log(`Updated ${updated} order customerIds`);
    }
  }

  async getCustomers(userId: string, options: GetCustomersOptions = {}) {
    const page = Math.max(1, Number(options.page || 1));

    /**
     * محدودیت سخت برای جلوگیری از فشار به سرور
     * حتی اگر فرانت limit=500 بفرستد، نهایتاً 25 برمی‌گردد.
     */
    const limit = Math.min(25, Math.max(1, Number(options.limit || 25)));

    const q = (options.q || '').trim().toLowerCase();
    // Mobile numbers are stored in the canonical ASCII Iranian format by sync.
    // Normalising the query keeps Persian/Arabic digits and +98 input searchable.
    const mobile = normalizeIranMobile(options.mobile);
    const email = (options.email || '').trim().toLowerCase();
    const level = (options.level || '').trim();
    const status = (options.status || '').trim();
    const clubOnly = !!options.clubOnly;
    const sortDir = options.sortDir === 'asc' ? 'ASC' : 'DESC';

    const qb = this.customerRepository.createQueryBuilder('customer');

    qb.where('customer.userId = :userId', { userId });

    if (q) {
      qb.andWhere(
        `
        (
          LOWER(COALESCE(customer.firstName, '')) LIKE :q
          OR LOWER(COALESCE(customer.lastName, '')) LIKE :q
          OR LOWER(CONCAT(COALESCE(customer.firstName, ''), ' ', COALESCE(customer.lastName, ''))) LIKE :q
          OR LOWER(COALESCE(customer.email, '')) LIKE :q
          OR LOWER(COALESCE(customer.phone, '')) LIKE :q
          OR LOWER(COALESCE(customer.memberCode, '')) LIKE :q
          OR CAST(customer.wpCustomerId AS CHAR) LIKE :qRaw
        )
        `,
        {
          q: `%${q}%`,
          qRaw: `%${q}%`,
        },
      );
    }

    if (mobile) {
      qb.andWhere(`LOWER(COALESCE(customer.phone, '')) LIKE :mobile`, {
        mobile: `%${mobile}%`,
      });
    }

    if (email) {
      qb.andWhere(`LOWER(COALESCE(customer.email, '')) LIKE :email`, {
        email: `%${email}%`,
      });
    }

    /**
     * سطح مشتری: سطح واقعی محاسبه‌شده توسط بک‌اند بر اساس سطح‌بندی تعریف‌شده‌ی
     * کاربر (LoyaltyTier) است که در زمان sync روی customer.loyaltyTier نوشته
     * می‌شود؛ اینجا فقط فیلتر می‌کنیم، نه محاسبه.
     */
    if (level) {
      qb.andWhere('customer.loyaltyTier = :level', { level });
    }

    if (status === 'فعال') {
      qb.andWhere('customer.isActive = true');
    } else if (status === 'غیرفعال' || status === 'مسدود') {
      // The source has one persisted active flag; blocked members are inactive
      // until a distinct block state is introduced by the WordPress contract.
      qb.andWhere('customer.isActive = false');
    }

    if (clubOnly) {
      qb.andWhere('customer.isMember = true');
    }

    const sortableColumns: Record<string, string> = {
      fullName: 'customer.firstName',
      code: 'customer.wpCustomerId',
      mobile: 'customer.phone',
      email: 'customer.email',
      level: 'customer.totalPoints',
      totalPoints: 'customer.totalPoints',
      usablePoints: 'customer.usablePoints',
      lastPurchaseAmount: 'customer.totalSpent',
      lastPurchaseDate: 'customer.lastOrderAt',
      createdAt: 'customer.createdAt',
      status: 'customer.createdAt',
    };

    const orderBy =
      sortableColumns[options.sortKey || 'createdAt'] || 'customer.createdAt';

    qb.orderBy(orderBy, sortDir);
    qb.skip((page - 1) * limit);
    qb.take(limit);

    const [customers, total] = await qb.getManyAndCount();

    return {
      success: true,
      data: customers,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getOrders(userId: string, options: GetOrdersOptions = {}) {
    const page = Math.max(1, Number(options.page || 1));
    const limit = Math.min(25, Math.max(1, Number(options.limit || 25)));
    const q = (options.q || '').trim().toLowerCase();
    const status = (options.status || '').trim();
    const sortDir = options.sortDir === 'asc' ? 'ASC' : 'DESC';

    const qb = this.orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.customer', 'customer')
      .where('order.userId = :userId', { userId });

    if (q) {
      qb.andWhere(
        `
        (
          LOWER(COALESCE(order.orderNumber, '')) LIKE :q
          OR LOWER(COALESCE(order.status, '')) LIKE :q
          OR LOWER(COALESCE(customer.firstName, '')) LIKE :q
          OR LOWER(COALESCE(customer.lastName, '')) LIKE :q
          OR LOWER(CONCAT(COALESCE(customer.firstName, ''), ' ', COALESCE(customer.lastName, ''))) LIKE :q
          OR LOWER(COALESCE(customer.email, '')) LIKE :q
          OR CAST(order.wpOrderId AS CHAR) LIKE :qRaw
        )
        `,
        {
          q: `%${q}%`,
          qRaw: `%${q}%`,
        },
      );
    }

    if (status && status !== 'همه') {
      qb.andWhere('order.status = :status', { status });
    }

    const sortableColumns: Record<string, string> = {
      orderNumber: 'order.orderNumber',
      status: 'order.status',
      total: 'order.total',
      discount: 'order.discount',
      shipping: 'order.shipping',
      dateCreated: 'order.dateCreated',
      dateCompleted: 'order.dateCompleted',
      createdAt: 'order.dateCreated',
    };

    const orderBy =
      sortableColumns[options.sortKey || 'dateCreated'] || 'order.dateCreated';

    qb.orderBy(orderBy, sortDir);
    qb.skip((page - 1) * limit);
    qb.take(limit);

    const [orders, total] = await qb.getManyAndCount();

    return {
      success: true,
      data: orders,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
