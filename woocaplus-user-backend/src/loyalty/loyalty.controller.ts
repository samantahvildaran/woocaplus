import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Param,
  Body,
  Headers,
  Header,
  UnauthorizedException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { LoyaltyService } from './loyalty.service';
import { CreateLoyaltyTierDto } from './dto/create-loyalty-tier.dto';
import { UpdateLoyaltyTierDto } from './dto/update-loyalty-tier.dto';
import {
  PreviewPointRateDto,
  TogglePointRateDto,
  UpdatePointRateDto,
} from './dto/point-rate.dto';
import { PluginService } from '../plugin/plugin.service';

@Controller()
export class LoyaltyController {
  constructor(
    private readonly loyaltyService: LoyaltyService,
    private readonly jwtService: JwtService,

    @Inject(forwardRef(() => PluginService))
    private readonly pluginService: PluginService,
  ) {}

  private extractPanelUserId(authHeader: string): string {
    const token = authHeader?.replace('Bearer ', '');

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

  private async extractPluginUserId(
    authHeader: string,
    siteUrl?: string,
  ): Promise<string> {
    const token = authHeader?.replace('Bearer ', '');

    if (!token) {
      throw new UnauthorizedException('توکن ارسال نشده');
    }

    const result = await this.pluginService.verifyToken(token, siteUrl);
    const userId = result?.user?.id;

    if (!userId) {
      throw new UnauthorizedException('توکن پلاگین نامعتبر است');
    }

    return userId;
  }

  @Get('loyalty/backup')
  @Header(
    'Cache-Control',
    'private, no-store, no-cache, must-revalidate, max-age=0',
  )
  @Header('Pragma', 'no-cache')
  async getBackup(@Headers('authorization') authHeader: string) {
    const userId = this.extractPanelUserId(authHeader);
    return this.loyaltyService.getBackup(userId);
  }

  @Get('loyalty/tiers')
  async getTiers(@Headers('authorization') authHeader: string) {
    const userId = this.extractPanelUserId(authHeader);
    return this.loyaltyService.getTiers(userId);
  }

  @Get('loyalty/tiers/:id')
  async getTierById(
    @Headers('authorization') authHeader: string,
    @Param('id') id: string,
  ) {
    const userId = this.extractPanelUserId(authHeader);
    return this.loyaltyService.getTierById(userId, id);
  }

  @Post('loyalty/tiers')
  async createTier(
    @Headers('authorization') authHeader: string,
    @Body() body: CreateLoyaltyTierDto,
  ) {
    const userId = this.extractPanelUserId(authHeader);
    return this.loyaltyService.createTier(userId, body);
  }

  @Patch('loyalty/tiers/:id')
  async updateTier(
    @Headers('authorization') authHeader: string,
    @Param('id') id: string,
    @Body() body: UpdateLoyaltyTierDto,
  ) {
    const userId = this.extractPanelUserId(authHeader);
    return this.loyaltyService.updateTier(userId, id, body);
  }

  @Delete('loyalty/tiers/:id')
  async deleteTier(
    @Headers('authorization') authHeader: string,
    @Param('id') id: string,
  ) {
    const userId = this.extractPanelUserId(authHeader);
    return this.loyaltyService.deleteTier(userId, id);
  }

  @Get('loyalty/point-rate')
  async getPointRate(@Headers('authorization') authHeader: string) {
    const userId = this.extractPanelUserId(authHeader);
    return this.loyaltyService.getPointRate(userId);
  }

  @Put('loyalty/point-rate')
  async updatePointRate(
    @Headers('authorization') authHeader: string,
    @Body() body: UpdatePointRateDto,
  ) {
    const userId = this.extractPanelUserId(authHeader);
    return this.loyaltyService.updatePointRate(userId, body);
  }

  @Post('loyalty/point-rate/preview')
  async previewPointRate(
    @Headers('authorization') authHeader: string,
    @Body() body: PreviewPointRateDto,
  ) {
    const userId = this.extractPanelUserId(authHeader);
    return this.loyaltyService.previewPointRate(userId, body);
  }

  @Patch('loyalty/point-rate/toggle')
  async togglePointRate(
    @Headers('authorization') authHeader: string,
    @Body() body: TogglePointRateDto,
  ) {
    const userId = this.extractPanelUserId(authHeader);
    return this.loyaltyService.togglePointRate(userId, body);
  }

  @Delete('loyalty/point-rate')
  async deletePointRate(@Headers('authorization') authHeader: string) {
    const userId = this.extractPanelUserId(authHeader);
    return this.loyaltyService.deletePointRate(userId);
  }

  @Get('plugin/loyalty/rewards')
  @Header(
    'Cache-Control',
    'private, no-store, no-cache, must-revalidate, max-age=0',
  )
  @Header('Pragma', 'no-cache')
  async getPluginRewards(
    @Headers('authorization') authHeader: string,
    @Headers('x-site-url') siteUrl?: string,
  ) {
    const userId = await this.extractPluginUserId(authHeader, siteUrl);
    return this.loyaltyService.getPluginLoyaltyPayload(userId);
  }
}
