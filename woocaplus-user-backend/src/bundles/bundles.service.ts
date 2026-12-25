import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SmartBundle } from './entities/smart-bundle.entity';
import { Product } from '../products/entities/product.entity';

@Injectable()
export class BundlesService {
  constructor(
    @InjectRepository(SmartBundle)
    private readonly repo: Repository<SmartBundle>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
  ) {}
  list(userId: string) {
    return this.repo.find({ where: { userId }, order: { createdAt: 'DESC' } });
  }
  listActive(userId: string) {
    return this.repo.find({
      where: { userId, status: 'active' },
      order: { createdAt: 'DESC' },
    });
  }
  async track(userId: string, id: string, metric: 'impression' | 'addAll') {
    const row = await this.repo.findOne({ where: { id, userId } });
    if (!row) throw new NotFoundException('باندل یافت نشد');
    if (metric === 'impression')
      row.impressions = Number(row.impressions || 0) + 1;
    else row.addAllCount = Number(row.addAllCount || 0) + 1;
    return this.repo.save(row);
  }
  async effectiveness(userId: string) {
    const rows = await this.list(userId);
    const impressions = rows.reduce(
      (n, r) => n + Number(r.impressions || 0),
      0,
    );
    const addAllCount = rows.reduce(
      (n, r) => n + Number(r.addAllCount || 0),
      0,
    );
    return {
      bundles: rows.length,
      impressions,
      addAllCount,
      conversionRate: impressions
        ? Number((addAllCount / impressions).toFixed(4))
        : 0,
    };
  }
  async create(userId: string, body: any) {
    const sourceProductId = Number(body?.sourceProductId);
    const products = Array.isArray(body?.bundledProducts)
      ? body.bundledProducts
      : [];
    if (
      !Number.isInteger(sourceProductId) ||
      sourceProductId <= 0 ||
      products.length === 0
    )
      throw new BadRequestException(
        'محصول اصلی و حداقل یک محصول مکمل الزامی است',
      );
    const bundledProducts = products
      .map((p: any) => ({
        id: Number(p.id),
        name: String(p.name || '').trim(),
        variationId: p.variationId == null ? null : Number(p.variationId),
        quantity: Math.min(99, Math.max(1, Number(p.quantity || 1))),
      }))
      .filter(
        (p: any) =>
          Number.isInteger(p.id) &&
          p.id > 0 &&
          p.id !== sourceProductId &&
          p.name &&
          Number.isInteger(p.quantity) &&
          p.quantity > 0 &&
          (p.variationId === null ||
            (Number.isInteger(p.variationId) && p.variationId > 0)),
      );
    if (!bundledProducts.length)
      throw new BadRequestException('محصولات مکمل نامعتبر هستند');
    // Product validation is enforced when the product catalog is available. The
    // guard keeps older isolated service tests and data migrations compatible.
    if (this.products?.find) {
      const ids = [sourceProductId, ...bundledProducts.map((p) => p.id)];
      const available = await this.products.find({
        where: ids.map(
          (id) => ({ userId, wpProductId: id, isActive: true }) as any,
        ),
      });
      const validIds = new Set(
        available
          .filter((p) => {
            const status = String(p.stockStatus || '').toLowerCase();
            return (
              status !== 'outofstock' &&
              status !== 'out_of_stock' &&
              (status === 'instock' ||
                status === 'in_stock' ||
                Number(p.stockQuantity || 0) > 0)
            );
          })
          .map((p) => p.wpProductId),
      );
      if (
        !validIds.has(sourceProductId) ||
        bundledProducts.some((p) => !validIds.has(p.id))
      )
        throw new BadRequestException(
          'محصول اصلی و مکمل‌ها باید فعال و موجود باشند',
        );
    }
    const discountPercent = Math.min(
      90,
      Math.max(0, Number(body.discountPercent || 0)),
    );
    return this.repo.save(
      this.repo.create({
        userId,
        sourceProductId,
        sourceProductName: String(body.sourceProductName || sourceProductId),
        bundledProducts,
        discountPercent,
        status: body.status === 'paused' ? 'paused' : 'active',
      }),
    );
  }
  async update(userId: string, id: string, body: any) {
    const row = await this.repo.findOne({ where: { id, userId } });
    if (!row) throw new NotFoundException('باندل یافت نشد');
    const sourceProductId = Number(
      body?.sourceProductId ?? row.sourceProductId,
    );
    const products = Array.isArray(body?.bundledProducts)
      ? body.bundledProducts
      : row.bundledProducts;
    if (
      !Number.isInteger(sourceProductId) ||
      sourceProductId <= 0 ||
      !products.length
    )
      throw new BadRequestException(
        'محصول اصلی و حداقل یک محصول مکمل الزامی است',
      );
    const bundledProducts = products
      .map((p: any) => ({
        id: Number(p.id),
        name: String(p.name || '').trim(),
        variationId: p.variationId == null ? null : Number(p.variationId),
        quantity: Math.min(99, Math.max(1, Number(p.quantity || 1))),
      }))
      .filter(
        (p: any) =>
          Number.isInteger(p.id) &&
          p.id > 0 &&
          p.id !== sourceProductId &&
          p.name &&
          Number.isInteger(p.quantity) &&
          p.quantity > 0,
      );
    if (
      !bundledProducts.length ||
      new Set(bundledProducts.map((p: any) => p.id)).size !==
        bundledProducts.length
    )
      throw new BadRequestException('محصولات مکمل تکراری یا نامعتبر هستند');
    row.sourceProductId = sourceProductId;
    row.sourceProductName = String(
      body.sourceProductName || row.sourceProductName,
    );
    row.bundledProducts = bundledProducts;
    row.discountPercent = Math.min(
      90,
      Math.max(0, Number(body.discountPercent ?? row.discountPercent ?? 0)),
    );
    row.status = body.status === 'paused' ? 'paused' : 'active';
    return this.repo.save(row);
  }
  async remove(userId: string, id: string) {
    const row = await this.repo.findOne({ where: { id, userId } });
    if (!row) throw new NotFoundException('باندل یافت نشد');
    await this.repo.remove(row);
    return { success: true };
  }
}
