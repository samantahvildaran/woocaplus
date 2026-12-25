import {
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  APP_ERROR_CODES,
  throwAppError,
} from '../common/errors/app-error-catalog';
import { PluginService } from '../plugin/plugin.service';
import { OperationalSyncService } from './operational-sync.service';
import { SyncService } from './sync.service';

@Controller('plugin')
export class SyncController {
  private readonly logger = new Logger(SyncController.name);

  constructor(
    private readonly syncService: SyncService,
    private readonly operationalSyncService: OperationalSyncService,
    private readonly pluginService: PluginService,
    private readonly jwtService: JwtService,
  ) {}

  private extractUserId(authHeader: string, requestId?: string): string {
    const token = authHeader?.replace(/^Bearer\s+/i, '')?.trim();

    if (!token) {
      throwAppError(
        APP_ERROR_CODES.UNAUTHORIZED,
        { source: 'backend', requestId },
        {
          userTitle: 'ورود لازم است',
          userMessage: 'نشست کاربری معتبر نیست. دوباره وارد حساب خود شوید.',
          suggestedAction: 'پس از ورود دوباره، همگام‌سازی را تکرار کنید.',
          actionCode: 'REFRESH_PAGE',
        },
      );
    }

    try {
      const decoded = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET,
      });

      if (!decoded?.sub) {
        throwAppError(
          APP_ERROR_CODES.UNAUTHORIZED,
          { source: 'backend', requestId },
          {
            userTitle: 'نشست منقضی شده است',
            userMessage: 'اعتبار ورود شما پایان یافته است. دوباره وارد شوید.',
            suggestedAction: 'پس از ورود دوباره، همگام‌سازی را تکرار کنید.',
            actionCode: 'REFRESH_PAGE',
          },
        );
      }

      return String(decoded.sub);
    } catch (error) {
      if (error && typeof error === 'object' && 'getStatus' in error) {
        throw error;
      }

      throwAppError(
        APP_ERROR_CODES.UNAUTHORIZED,
        { source: 'backend', requestId },
        {
          userTitle: 'نشست منقضی شده است',
          userMessage: 'اعتبار ورود شما پایان یافته است. دوباره وارد شوید.',
          suggestedAction: 'پس از ورود دوباره، همگام‌سازی را تکرار کنید.',
          actionCode: 'REFRESH_PAGE',
        },
      );
    }
  }

  /** Admin/dev: sync every active site through the legacy inline path. */
  @Post('sync-all')
  @HttpCode(HttpStatus.OK)
  async syncAll(@Headers('x-request-id') requestId?: string) {
    return this.syncService.handleAutoSync(requestId);
  }

  /**
   * CRM manual sync.
   *
   * Use the same cursor/checkpoint engine as the worker. This is intentionally
   * synchronous so the current panel API contract remains unchanged.
   */
  @Post('sync-now')
  @HttpCode(HttpStatus.OK)
  async syncNow(
    @Headers('authorization') authHeader: string,
    @Headers('x-request-id') requestId?: string,
  ) {
    const userId = this.extractUserId(authHeader, requestId);

    this.logger.log(
      `Manual sync requested user=${userId} requestId=${requestId || '-'}`,
    );

    const apiToken = await this.pluginService.getActiveToken(userId);

    if (!apiToken?.siteUrl) {
      this.logger.warn(
        `Manual sync rejected user=${userId} reason=active_token_missing requestId=${requestId || '-'}`,
      );
      throwAppError(APP_ERROR_CODES.AUTH_TOKEN_MISSING, {
        source: 'plugin',
        requestId,
      });
    }

    this.logger.log(
      `Manual sync starting user=${userId} site=${apiToken.siteUrl} requestId=${requestId || '-'}`,
    );

    const result = await this.operationalSyncService.syncSiteDetailed(
      apiToken.id,
      undefined,
      requestId,
    );

    this.logger.log(
      `Manual sync finished user=${userId} status=${result.status} total=${result.summary.total} succeeded=${result.summary.succeeded} failed=${result.summary.failed} requestId=${requestId || '-'}`,
    );

    return {
      success: result.success,
      status: result.status,
      userTitle: result.summary.userTitle,
      message: result.message,
      siteUrl: apiToken.siteUrl,
      queued: false as const,
      resources: result.resources,
      summary: result.summary,
      ...(result.error ? { error: result.error } : {}),
    };
  }
}
