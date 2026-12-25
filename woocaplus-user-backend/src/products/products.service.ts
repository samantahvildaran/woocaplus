import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './entities/product.entity';

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);

  constructor(
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
  ) {}

  async syncProducts(userId: string, products: any[]) {
    let created = 0;
    let updated = 0;

    for (const data of products) {
      const existing = await this.productRepository.findOne({
        where: { wpProductId: data.wpProductId, userId },
      });

      if (existing) {
        await this.productRepository.update(existing.id, {
          name: data.name,
          price: data.price,
          stockQuantity: data.stockQuantity,
          totalSales: data.totalSales,
          isActive: data.isActive,
        });
        updated++;
      } else {
        await this.productRepository.save({
          wpProductId: data.wpProductId,
          name: data.name || '',
          sku: data.sku || '',
          price: data.price || 0,
          regularPrice: data.regularPrice || 0,
          salePrice: data.salePrice || 0,
          stockQuantity: data.stockQuantity || 0,
          stockStatus: data.stockStatus || '',
          categories: data.categories || [],
          mainImage: data.mainImage || '',
          totalSales: data.totalSales || 0,
          isActive: data.isActive !== false,
          userId,
          user: { id: userId },
        });
        created++;
      }
    }

    this.logger.log(`Sync products: ${created} created, ${updated} updated`);
    return { created, updated, total: products.length };
  }

  async getTotalProducts(userId: string): Promise<number> {
    return this.productRepository.count({ where: { userId } });
  }

  async getProducts(userId: string, page = 1, limit = 50) {
    const [products, total] = await this.productRepository.findAndCount({
      where: { userId },
      skip: (page - 1) * limit,
      take: limit,
      order: { totalSales: 'DESC' },
    });

    return {
      data: products,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
