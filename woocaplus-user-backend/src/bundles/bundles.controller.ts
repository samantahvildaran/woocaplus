import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Patch,
  UnauthorizedException,
  Query,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { BundlesService } from './bundles.service';
import { PluginService } from '../plugin/plugin.service';

@Controller('smart-bundles')
export class BundlesController {
  constructor(
    private readonly service: BundlesService,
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
  @Get('effectiveness') effectiveness(@Headers('authorization') auth: string) {
    return this.service.effectiveness(this.userId(auth));
  }
  @Get('plugin') async pluginList(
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
      bundles: await this.service.listActive(String(result.user.id)),
    };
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
  @Post('plugin/track') async track(
    @Headers('authorization') auth: string,
    @Headers('x-site-url') siteUrl: string,
    @Body() body: { id?: string; metric?: 'impression' | 'addAll' },
  ) {
    const token = auth?.replace(/^Bearer\s+/i, '');
    if (
      !token ||
      !body?.id ||
      !['impression', 'addAll'].includes(String(body.metric))
    )
      throw new UnauthorizedException('درخواست نامعتبر است');
    const result = await this.plugin.verifyToken(token, siteUrl);
    if (!result?.user?.id)
      throw new UnauthorizedException('توکن پلاگین نامعتبر است');
    return {
      success: true,
      bundle: await this.service.track(
        String(result.user.id),
        body.id,
        body.metric as any,
      ),
    };
  }
  @Delete(':id') remove(
    @Headers('authorization') auth: string,
    @Param('id') id: string,
  ) {
    return this.service.remove(this.userId(auth), id);
  }
}
