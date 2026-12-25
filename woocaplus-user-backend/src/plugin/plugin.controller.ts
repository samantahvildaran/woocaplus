import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Query,
  Res,
  HttpCode,
  HttpStatus,
  Headers,
  UnauthorizedException,
  NotFoundException,
  BadRequestException,
  UseGuards,
  Inject,
  forwardRef,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Response } from 'express';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { PluginService } from './plugin.service';
import { SignatureGuard } from '../security/guards/signature.guard';
import { CreatePluginCustomerDto } from './dto/create-plugin-customer.dto';
import { OperationalSyncService } from '../sync/operational-sync.service';

@Controller('plugin')
export class PluginController {
  private readonly logger = new Logger(PluginController.name);

  constructor(
    private readonly pluginService: PluginService,
    private readonly jwtService: JwtService,
    @Inject(forwardRef(() => OperationalSyncService))
    private readonly operationalSyncService: OperationalSyncService,
  ) {}

  private pluginFilePath(name: string) {
    return join(process.cwd(), 'public', 'plugin', name);
  }

  /** دانلود آخرین نسخه افزونه وردپرس */
  @Get('download')
  downloadPlugin(@Res() res: Response) {
    const filePath = this.pluginFilePath('woocaplus-plugin.zip');
    if (!existsSync(filePath)) {
      throw new NotFoundException('فایل افزونه یافت نشد');
    }
    return res.download(filePath, 'woocaplus-plugin.zip');
  }

  /** نسخه افزونه بسته‌بندی‌شده */
  @Get('version')
  getPluginVersion() {
    const versionPath = this.pluginFilePath('version.json');
    if (!existsSync(versionPath)) {
      throw new NotFoundException('اطلاعات نسخه افزونه در دسترس نیست');
    }
    try {
      return JSON.parse(readFileSync(versionPath, 'utf8'));
    } catch {
      throw new NotFoundException('اطلاعات نسخه افزونه معتبر نیست');
    }
  }

  private extractUserId(authHeader: string): string {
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

  private async extractUserIdFromPluginToken(
    authHeader: string,
    siteUrl?: string,
  ): Promise<string> {
    const token = authHeader?.replace('Bearer ', '')?.trim();

    if (!token) {
      throw new UnauthorizedException('توکن ارسال نشده');
    }

    const result = await this.pluginService.verifyToken(token, siteUrl);
    const userId = result?.user?.id;

    if (!userId) {
      throw new UnauthorizedException('توکن نامعتبر است');
    }

    return userId;
  }

  @Post('connect-site')
  @HttpCode(HttpStatus.OK)
  async connectSite(@Body() body: { siteUrl: string; pairingCode: string }) {
    const result = await this.pluginService.connectSiteByDomain(
      body.siteUrl,
      body.pairingCode,
    );

    // Token is created here. Start the first pull immediately through the
    // canonical cursor/checkpoint engine instead of the legacy page-based path.
    if (result.userId) {
      void (async () => {
        const apiToken = await this.pluginService.getActiveToken(result.userId);
        if (!apiToken?.id) {
          this.logger.warn(
            `Post-connect sync skipped for ${body.siteUrl}: active token not found`,
          );
          return;
        }

        const syncResult = await this.operationalSyncService.syncSiteDetailed(
          apiToken.id,
        );

        if (
          syncResult.status !== 'success' &&
          syncResult.status !== 'partial_success'
        ) {
          this.logger.warn(
            `Post-connect operational sync incomplete for ${body.siteUrl}: status=${syncResult.status}`,
          );
        }
      })().catch((err: any) => {
        this.logger.warn(
          `Post-connect operational sync failed for ${body.siteUrl}: ${err?.message || err}`,
        );
      });
    }

    const { userId: _userId, ...publicResult } = result as any;
    return publicResult;
  }

  @Post('register-site')
  @HttpCode(HttpStatus.OK)
  async registerSite(
    @Headers('authorization') authHeader: string,
    @Body() body: { siteUrl: string },
  ) {
    const userId = this.extractUserId(authHeader);
    return this.pluginService.registerSite(userId, body.siteUrl);
  }

  @Delete('disconnect-site')
  @HttpCode(HttpStatus.OK)
  async disconnectSite(@Headers('authorization') authHeader: string) {
    const userId = this.extractUserId(authHeader);
    await this.pluginService.disconnectSite(userId);
    return { message: 'اتصال قطع شد' };
  }

  @Get('site-info')
  async getSiteInfo(
    @Headers('authorization') authHeader: string,
    @Headers('x-site-url') siteUrl?: string,
  ) {
    const userId = siteUrl
      ? await this.extractUserIdFromPluginToken(authHeader, siteUrl)
      : this.extractUserId(authHeader);

    return this.pluginService.getSiteInfo(userId);
  }

  @Get('stats')
  async getStats(
    @Headers('authorization') authHeader: string,
    @Headers('x-site-url') siteUrl?: string,
  ) {
    const userId = siteUrl
      ? await this.extractUserIdFromPluginToken(authHeader, siteUrl)
      : this.extractUserId(authHeader);

    return this.pluginService.getStats(userId);
  }

  @Get('customers')
  async getCustomers(
    @Headers('authorization') authHeader: string,
    @Headers('x-site-url') siteUrl?: string,
    @Query('page') page = 1,
    @Query('limit') limit = 50,
  ) {
    const userId = siteUrl
      ? await this.extractUserIdFromPluginToken(authHeader, siteUrl)
      : this.extractUserId(authHeader);

    return this.pluginService.getCustomers(userId, +page, +limit);
  }

  @Post('customers')
  @HttpCode(HttpStatus.OK)
  async createCustomerFromPanel(
    @Headers('authorization') authHeader: string,
    @Body() body: CreatePluginCustomerDto,
  ) {
    const userId = this.extractUserId(authHeader);
    return this.pluginService.createCustomerFromPanel(userId, body);
  }

  @Get('orders')
  async getOrders(
    @Headers('authorization') authHeader: string,
    @Headers('x-site-url') siteUrl?: string,
    @Query('page') page = 1,
    @Query('limit') limit = 50,
  ) {
    const userId = siteUrl
      ? await this.extractUserIdFromPluginToken(authHeader, siteUrl)
      : this.extractUserId(authHeader);

    return this.pluginService.getOrders(userId, +page, +limit);
  }

  @Get('products')
  async getProducts(
    @Headers('authorization') authHeader: string,
    @Headers('x-site-url') siteUrl?: string,
    @Query('page') page = 1,
    @Query('limit') limit = 50,
  ) {
    const userId = siteUrl
      ? await this.extractUserIdFromPluginToken(authHeader, siteUrl)
      : this.extractUserId(authHeader);

    return this.pluginService.getProducts(userId, +page, +limit);
  }

  @Get('loyalty/rewards')
  async getLoyaltyRewards(
    @Headers('authorization') authHeader: string,
    @Headers('x-site-url') siteUrl?: string,
  ) {
    const userId = siteUrl
      ? await this.extractUserIdFromPluginToken(authHeader, siteUrl)
      : this.extractUserId(authHeader);

    return this.pluginService.getLoyaltyRewards(userId);
  }

  @Post('sync/customers')
  @UseGuards(SignatureGuard)
  @HttpCode(HttpStatus.OK)
  async syncCustomers(
    @Headers('authorization') authHeader: string,
    @Headers('x-site-url') siteUrl: string,
    @Body() body: { customers: any[] },
  ) {
    const userId = await this.extractUserIdFromPluginToken(authHeader, siteUrl);
    return this.pluginService.syncCustomers(userId, body.customers || []);
  }

  @Post('sync/orders')
  @UseGuards(SignatureGuard)
  @HttpCode(HttpStatus.OK)
  async syncOrders(
    @Headers('authorization') authHeader: string,
    @Headers('x-site-url') siteUrl: string,
    @Body() body: { orders: any[] },
  ) {
    const userId = await this.extractUserIdFromPluginToken(authHeader, siteUrl);
    return this.pluginService.syncOrders(userId, body.orders || []);
  }

  @Post('sync/products')
  @UseGuards(SignatureGuard)
  @HttpCode(HttpStatus.OK)
  async syncProducts(
    @Headers('authorization') authHeader: string,
    @Headers('x-site-url') siteUrl: string,
    @Body() body: { products: any[] },
  ) {
    const userId = await this.extractUserIdFromPluginToken(authHeader, siteUrl);
    return this.pluginService.syncProducts(userId, body.products || []);
  }

  @Post('verify-token')
  @HttpCode(HttpStatus.OK)
  async verifyToken(
    @Headers('authorization') authHeader: string,
    @Body() body?: { siteUrl?: string },
  ) {
    const token = authHeader?.replace('Bearer ', '')?.trim();

    if (!token) {
      throw new UnauthorizedException('توکن ارسال نشده');
    }

    return this.pluginService.verifyToken(token, body?.siteUrl);
  }

  @Post('refresh-token')
  @HttpCode(HttpStatus.OK)
  refreshToken(@Headers('authorization') authHeader: string) {
    const token = authHeader?.replace('Bearer ', '')?.trim();

    if (!token) {
      throw new UnauthorizedException('توکن ارسال نشده');
    }

    return this.pluginService.refreshToken(token);
  }

  @Get('me')
  async me(
    @Headers('authorization') authHeader: string,
    @Headers('x-site-url') siteUrl?: string,
  ) {
    const token = authHeader?.replace('Bearer ', '')?.trim();

    if (!token) {
      throw new UnauthorizedException('توکن ارسال نشده');
    }

    const result = await this.pluginService.verifyToken(token, siteUrl);
    return result.user;
  }

  @Post('generate-token')
  @HttpCode(HttpStatus.OK)
  async generateToken(
    @Headers('authorization') authHeader: string,
    @Body() body: { siteUrl: string; siteName?: string },
  ) {
    const userId = this.extractUserId(authHeader);

    return this.pluginService.generateToken(
      userId,
      body.siteUrl,
      body.siteName,
    );
  }

  @Get('tokens')
  async getTokens(@Headers('authorization') authHeader: string) {
    const userId = this.extractUserId(authHeader);
    return this.pluginService.getUserTokens(userId);
  }

  @Get('connection-status')
  async connectionStatus(@Headers('authorization') authHeader: string) {
    const userId = this.extractUserId(authHeader);
    return this.pluginService.checkSiteConnection(userId);
  }

  @Post('deactivate-token')
  @HttpCode(HttpStatus.OK)
  async deactivateToken(@Headers('authorization') authHeader: string) {
    const userId = this.extractUserId(authHeader);
    await this.pluginService.deactivateToken(userId);
    return { message: 'توکن غیرفعال شد' };
  }
}
