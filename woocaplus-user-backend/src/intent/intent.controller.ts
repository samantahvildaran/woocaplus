import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { IntentService } from './intent.service';
import { PluginService } from '../plugin/plugin.service';

@Controller('intent-rules')
export class IntentController {
  constructor(
    private readonly service: IntentService,
    private readonly jwt: JwtService,
    private readonly plugin: PluginService,
  ) {}
  private userId(auth: string) {
    const token = auth?.replace(/^Bearer\s+/i, '');
    if (!token) throw new UnauthorizedException('توکن ارسال نشده');
    try {
      const p = this.jwt.verify(token, { secret: process.env.JWT_SECRET });
      if (!p?.sub) throw new Error();
      return String(p.sub);
    } catch {
      throw new UnauthorizedException('توکن نامعتبر است');
    }
  }
  @Get() list(@Headers('authorization') auth: string) {
    return this.service.list(this.userId(auth));
  }
  @Post() create(@Headers('authorization') auth: string, @Body() body: any) {
    return this.service.create(this.userId(auth), body);
  }
  @Patch(':id') update(
    @Headers('authorization') auth: string,
    @Param('id') id: string,
    @Body() body: any,
  ) {
    return this.service.update(this.userId(auth), id, body);
  }
  @Delete(':id') remove(
    @Headers('authorization') auth: string,
    @Param('id') id: string,
  ) {
    return this.service.remove(this.userId(auth), id);
  }
  @Post('evaluate') evaluate(
    @Headers('authorization') auth: string,
    @Body() body: { ruleId?: string },
  ) {
    return this.service.evaluate(this.userId(auth), body?.ruleId);
  }
  @Post('offers') offers(
    @Headers('authorization') auth: string,
    @Body() body: { ruleId?: string },
  ) {
    return this.service.generateOffers(this.userId(auth), body?.ruleId);
  }
  @Get('plugin/offers') async pluginOffers(
    @Headers('authorization') auth: string,
    @Headers('x-site-url') siteUrl?: string,
  ) {
    const token = auth?.replace(/^Bearer\s+/i, '');
    if (!token) throw new UnauthorizedException('توکن ارسال نشده');
    const result = await this.plugin.verifyToken(token, siteUrl);
    if (!result?.user?.id)
      throw new UnauthorizedException('توکن پلاگین نامعتبر است');
    return {
      success: true,
      offers: await this.service.listOffers(String(result.user.id)),
    };
  }
  @Post('plugin/redeem') async pluginRedeem(
    @Headers('authorization') auth: string,
    @Headers('x-site-url') siteUrl: string,
    @Body() body: { code?: string; orderId?: string },
  ) {
    const token = auth?.replace(/^Bearer\s+/i, '');
    if (!token || !body?.code)
      throw new UnauthorizedException('درخواست نامعتبر است');
    const result = await this.plugin.verifyToken(token, siteUrl);
    if (!result?.user?.id)
      throw new UnauthorizedException('توکن پلاگین نامعتبر است');
    return {
      success: true,
      offer: await this.service.redeemOffer(
        String(result.user.id),
        body.code.trim().toUpperCase(),
        body.orderId,
      ),
    };
  }
  @Get('effectiveness') effectiveness(
    @Headers('authorization') auth: string,
    @Query('ruleId') ruleId?: string,
  ) {
    return this.service.effectiveness(this.userId(auth), ruleId);
  }
}
