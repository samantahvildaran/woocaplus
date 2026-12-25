import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Order } from '../customers/entities/order.entity';
import { Product } from '../products/entities/product.entity';
import { Customer } from '../customers/entities/customer.entity';
import { OrderLineItem } from './entities/order-line-item.entity';

@Injectable()
export class OrderLineItemsService {
  constructor(
    @InjectRepository(OrderLineItem)
    private readonly lineItems: Repository<OrderLineItem>,
    @InjectRepository(Order)
    private readonly orders: Repository<Order>,
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
    @InjectRepository(Customer)
    private readonly customers: Repository<Customer>,
  ) {}

  /** Rebuild line items for a set of wpOrderIds belonging to userId (batch). */
  async rebuildForWpOrders(userId: string, wpOrderIds: number[]) {
    const ids = [...new Set(wpOrderIds.map(Number).filter(Boolean))];
    if (!ids.length) return;

    const orders = await this.orders.find({
      where: { userId, wpOrderId: In(ids) },
      select: [
        'id',
        'userId',
        'wpOrderId',
        'customerId',
        'items',
        'dateCreated',
        'status',
      ],
    });
    if (!orders.length) return;

    const productIds = new Set<number>();
    for (const order of orders) {
      for (const item of order.items || []) {
        const pid = Number(item?.productId || item?.product_id || 0);
        if (pid) productIds.add(pid);
      }
    }

    const products = productIds.size
      ? await this.products.find({
          where: { userId, wpProductId: In([...productIds]) },
          select: ['wpProductId', 'categories', 'name'],
        })
      : [];
    const productMap = new Map(products.map((p) => [p.wpProductId, p]));

    const customerIds = [
      ...new Set(orders.map((o) => o.customerId).filter(Boolean)),
    ] as string[];
    const memberSet = new Set<string>();
    if (customerIds.length) {
      const members = await this.customers
        .createQueryBuilder('c')
        .select('c.id', 'id')
        .where('c.id IN (:...ids)', { ids: customerIds })
        .andWhere('c.isMember = true')
        .getRawMany();
      for (const m of members) memberSet.add(m.id);
    }

    await this.lineItems.delete({
      userId,
      orderId: In(orders.map((o) => o.id)),
    });

    const rows: Partial<OrderLineItem>[] = [];
    for (const order of orders) {
      const items = Array.isArray(order.items) ? order.items : [];
      for (const raw of items) {
        const wpProductId =
          Number(raw?.productId || raw?.product_id || 0) || null;
        const product = wpProductId ? productMap.get(wpProductId) : null;
        let categories: string[] | null = null;
        if (Array.isArray(raw?.categories) && raw.categories.length) {
          categories = raw.categories.map(String);
        } else if (product?.categories?.length) {
          categories = product.categories;
        }

        rows.push({
          userId,
          orderId: order.id,
          wpOrderId: order.wpOrderId,
          customerId: order.customerId,
          wpProductId,
          productName: String(
            raw?.productName || raw?.name || product?.name || '',
          ).slice(0, 500),
          quantity: Math.max(1, Number(raw?.quantity || 1)),
          lineTotal: Number(raw?.total || 0) || 0,
          categories,
          orderedAt: order.dateCreated,
          orderStatus: String(order.status),
          isMemberOrder: !!(
            order.customerId && memberSet.has(order.customerId)
          ),
        });
      }
    }

    if (rows.length) {
      await this.lineItems.insert(rows);
    }
  }

  /** Rebuild all line items for a user (used after bulk sync). */
  async rebuildForUser(userId: string) {
    const orders = await this.orders.find({
      where: { userId },
      select: ['wpOrderId'],
    });
    const chunk = 200;
    for (let i = 0; i < orders.length; i += chunk) {
      await this.rebuildForWpOrders(
        userId,
        orders.slice(i, i + chunk).map((o) => o.wpOrderId),
      );
    }
  }
}
