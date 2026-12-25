import {
  Controller,
  Get,
  Query,
  Headers,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CustomersService } from './customers.service';

@Controller()
export class CustomersController {
  constructor(
    private readonly customersService: CustomersService,
    private readonly jwtService: JwtService,
  ) {}

  private extractPanelUserId(authHeader: string): string {
    const token = authHeader?.replace('Bearer ', '')?.trim();

    if (!token) {
      throw new UnauthorizedException('توکن ارسال نشده');
    }

    try {
      const decoded = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET,
      });

      if (!decoded?.sub) {
        throw new UnauthorizedException('توکن نامعتبر است');
      }

      return decoded.sub;
    } catch {
      throw new UnauthorizedException('توکن نامعتبر است');
    }
  }

  /**
   * لیست مشتریان از دیتابیس داخلی سیستم
   * GET /api/customers
   */
  @Get('customers/summary')
  async getCustomerSummary(@Headers('authorization') authHeader: string) {
    return this.customersService.getCustomerSummary(
      this.extractPanelUserId(authHeader),
    );
  }

  @Get('customers')
  async getCustomers(
    @Headers('authorization') authHeader: string,
    @Query('page') page = '1',
    @Query('limit') limit = '25',
    @Query('q') q?: string,
    @Query('mobile') mobile?: string,
    @Query('email') email?: string,
    @Query('level') level?: string,
    @Query('status') status?: string,
    @Query('clubOnly') clubOnly?: string,
    @Query('sortKey') sortKey?: string,
    @Query('sortDir') sortDir?: 'asc' | 'desc',
  ) {
    const userId = this.extractPanelUserId(authHeader);

    return this.customersService.getCustomers(userId, {
      page: Number(page) || 1,
      limit: Number(limit) || 25,
      q,
      mobile,
      email,
      level,
      status,
      clubOnly: clubOnly === 'true',
      sortKey,
      sortDir,
    });
  }

  /**
   * لیست سفارش‌ها از دیتابیس داخلی سیستم
   * GET /api/orders
   */
  @Get('orders')
  async getOrders(
    @Headers('authorization') authHeader: string,
    @Query('page') page = '1',
    @Query('limit') limit = '25',
    @Query('q') q?: string,
    @Query('status') status?: string,
    @Query('sortKey') sortKey?: string,
    @Query('sortDir') sortDir?: 'asc' | 'desc',
  ) {
    const userId = this.extractPanelUserId(authHeader);

    return this.customersService.getOrders(userId, {
      page: Number(page) || 1,
      limit: Number(limit) || 25,
      q,
      status,
      sortKey,
      sortDir,
    });
  }
}
