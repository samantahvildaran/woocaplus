import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ProductsService } from './products.service';
import { PluginService } from '../plugin/plugin.service';
import { SignatureGuard } from '../security/guards/signature.guard';

@Controller('plugin')
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
    private readonly pluginService: PluginService,
  ) {}

  @Post('sync/products')
  @UseGuards(SignatureGuard)
  async syncProducts(
    @Headers('authorization') authHeader: string,
    @Headers('x-site-url') siteUrl: string,
    @Body() body: { products?: unknown[] },
  ) {
    const token = authHeader?.replace(/^Bearer\s+/i, '').trim();
    if (!token || !siteUrl || !Array.isArray(body?.products)) {
      throw new BadRequestException('درخواست همگام‌سازی نامعتبر است');
    }
    const result = await this.pluginService.verifyToken(token, siteUrl);
    return this.productsService.syncProducts(result.user.id, body.products);
  }

  @Get('products')
  async getProducts(
    @Headers('authorization') authHeader: string,
    @Headers('x-site-url') siteUrl: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    const token = authHeader?.replace(/^Bearer\s+/i, '').trim();
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);
    if (
      !token ||
      !siteUrl ||
      !Number.isInteger(parsedPage) ||
      parsedPage < 1 ||
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > 100
    ) {
      throw new BadRequestException('پارامترهای درخواست نامعتبر است');
    }
    const result = await this.pluginService.verifyToken(token, siteUrl);
    return this.productsService.getProducts(
      result.user.id,
      parsedPage,
      parsedLimit,
    );
  }
}
