import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { timingSafeEqual } from 'crypto';
import { MessagingService } from './messaging.service';

@Controller('messaging')
export class MessagingController {
  constructor(
    private readonly messaging: MessagingService,
    private readonly jwt: JwtService,
  ) {}

  private userId(auth: string) {
    const token = auth?.replace(/^Bearer\s+/i, '');
    if (!token) throw new UnauthorizedException('توکن ارسال نشده');
    try {
      const payload = this.jwt.verify(token, {
        secret: process.env.JWT_SECRET,
      });
      if (!payload?.sub) throw new Error();
      return String(payload.sub);
    } catch {
      throw new UnauthorizedException('توکن نامعتبر است');
    }
  }

  @Post('preview') preview(
    @Headers('authorization') auth: string,
    @Body() body: { audienceFilter?: Record<string, any> },
  ) {
    return this.messaging.preview(
      this.userId(auth),
      body?.audienceFilter || {},
    );
  }
  @Post('drafts') create(
    @Headers('authorization') auth: string,
    @Body() body: any,
  ) {
    return this.messaging.createDraft(this.userId(auth), body);
  }
  @Get('campaigns') list(@Headers('authorization') auth: string) {
    return this.messaging.list(this.userId(auth));
  }
  @Post('campaigns/:id/dispatch') dispatch(
    @Headers('authorization') auth: string,
    @Param('id') id: string,
  ) {
    return this.messaging.dispatch(this.userId(auth), id);
  }
  @Get('campaigns/:id/report') report(
    @Headers('authorization') auth: string,
    @Param('id') id: string,
  ) {
    return this.messaging.report(this.userId(auth), id);
  }
  @Post('opt-out') optOut(
    @Headers('authorization') auth: string,
    @Body() body: { mobile: string },
  ) {
    return this.messaging.optOut(this.userId(auth), body?.mobile);
  }

  @Post('provider/callback') callback(
    @Headers('x-messaging-webhook-secret') secret: string,
    @Body()
    body: {
      recipientId?: string;
      status?: string;
      providerMessageId?: string;
      response?: Record<string, any>;
    },
  ) {
    const expected = process.env.MESSAGING_WEBHOOK_SECRET || '';
    const received =
      typeof secret === 'string' ? Buffer.from(secret) : Buffer.alloc(0);
    const expectedBuffer = Buffer.from(expected);
    if (
      !expected ||
      received.length !== expectedBuffer.length ||
      !timingSafeEqual(received, expectedBuffer)
    ) {
      throw new UnauthorizedException('webhook نامعتبر است');
    }
    return this.messaging.handleProviderCallback(body);
  }
}
