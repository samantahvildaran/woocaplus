import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Request, Response } from 'express';
import {
  APP_ERROR_CODES,
  AppErrorCode,
  AppErrorPayload,
  buildAppError,
  isAppErrorCode,
  mapHttpStatusToErrorCode,
  normalizeExternalError,
} from '../errors/app-error-catalog';

interface HttpExceptionBody {
  code?: unknown;
  error?: unknown;
  message?: unknown;
  statusCode?: unknown;
  details?: unknown;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const requestId = this.resolveRequestId(request);

    response.setHeader('x-request-id', requestId);

    const appError =
      exception instanceof HttpException
        ? this.fromHttpException(exception, requestId)
        : this.fromUnknownException(exception, requestId);

    if (!(exception instanceof HttpException) || appError.httpStatus >= 500) {
      this.logException(exception, request, requestId, appError);
    }

    response.status(appError.httpStatus).json({
      success: false,
      code: appError.code,
      message: appError.userMessage,
      statusCode: appError.httpStatus,
      error: appError,
      requestId,
      timestamp: new Date().toISOString(),
      path: request.originalUrl || request.url,
    });
  }

  private fromUnknownException(
    exception: unknown,
    requestId: string,
  ): AppErrorPayload {
    const normalized = normalizeExternalError(exception, {
      source: 'backend',
      requestId,
    });

    if (normalized.code !== APP_ERROR_CODES.UNKNOWN) {
      return normalized;
    }

    return buildAppError(APP_ERROR_CODES.INTERNAL_ERROR, {
      source: 'backend',
      requestId,
      rawCode:
        exception && typeof exception === 'object'
          ? String((exception as { name?: unknown }).name || 'unknown')
          : 'unknown',
    });
  }

  private fromHttpException(
    exception: HttpException,
    requestId: string,
  ): AppErrorPayload {
    const status = exception.getStatus();
    const body = exception.getResponse();

    if (body && typeof body === 'object') {
      const candidate = body as HttpExceptionBody;

      if (isAppErrorCode(candidate.code)) {
        const existing = candidate as unknown as AppErrorPayload;
        return buildAppError(
          existing.code,
          {
            source: existing.source ?? 'backend',
            resource: existing.resource,
            runId: existing.runId,
            requestId,
            recordId: existing.recordId,
            rawCode: existing.rawCode,
            httpStatus: status,
            attempt: existing.attempt,
            details:
              existing.details && typeof existing.details === 'object'
                ? existing.details
                : undefined,
            occurredAt: existing.occurredAt,
          },
          {
            userTitle: existing.userTitle,
            userMessage: existing.userMessage,
            suggestedAction: existing.suggestedAction,
            httpStatus: status,
            retryable: existing.retryable,
            actionCode: existing.actionCode,
            severity: existing.severity,
          },
        );
      }

      if (
        candidate.error &&
        typeof candidate.error === 'object' &&
        isAppErrorCode((candidate.error as { code?: unknown }).code)
      ) {
        const existing = candidate.error as AppErrorPayload;
        return buildAppError(
          existing.code,
          {
            source: existing.source ?? 'backend',
            resource: existing.resource,
            runId: existing.runId,
            requestId,
            recordId: existing.recordId,
            rawCode: existing.rawCode,
            httpStatus: status,
            attempt: existing.attempt,
            details: existing.details,
            occurredAt: existing.occurredAt,
          },
          {
            userTitle: existing.userTitle,
            userMessage: existing.userMessage,
            suggestedAction: existing.suggestedAction,
            httpStatus: status,
            retryable: existing.retryable,
            actionCode: existing.actionCode,
            severity: existing.severity,
          },
        );
      }
    }

    const code = this.resolveHttpExceptionCode(status, body);
    const message = this.extractSafeMessage(body, status);
    const validationDetails = this.extractValidationDetails(body);

    return buildAppError(
      code,
      {
        source: 'backend',
        requestId,
        httpStatus: status,
        details: validationDetails,
      },
      {
        httpStatus: status,
        ...(message ? { userMessage: message } : {}),
      },
    );
  }

  private resolveHttpExceptionCode(
    status: number,
    body: string | object,
  ): AppErrorCode {
    if (body && typeof body === 'object') {
      const candidate = body as HttpExceptionBody;
      if (isAppErrorCode(candidate.code)) {
        return candidate.code;
      }
    }

    if (status === HttpStatus.UNAUTHORIZED) {
      return APP_ERROR_CODES.UNAUTHORIZED;
    }
    if (status === HttpStatus.FORBIDDEN) {
      return APP_ERROR_CODES.FORBIDDEN;
    }

    return mapHttpStatusToErrorCode(status);
  }

  private extractSafeMessage(
    body: string | object,
    status: number,
  ): string | undefined {
    if (status >= 500) {
      return undefined;
    }

    if (typeof body === 'string') {
      return body.trim() || undefined;
    }

    const message = (body as HttpExceptionBody).message;
    if (typeof message === 'string') {
      return message.trim() || undefined;
    }

    if (Array.isArray(message)) {
      const items = message
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean);
      return items.length > 0 ? items.join('، ') : undefined;
    }

    return undefined;
  }

  private extractValidationDetails(
    body: string | object,
  ): Record<string, unknown> | undefined {
    if (!body || typeof body !== 'object') {
      return undefined;
    }

    const message = (body as HttpExceptionBody).message;
    if (!Array.isArray(message)) {
      return undefined;
    }

    const validationMessages = message
      .filter((item): item is string => typeof item === 'string')
      .slice(0, 20);

    return validationMessages.length > 0 ? { validationMessages } : undefined;
  }

  private resolveRequestId(request: Request): string {
    const supplied = request.header('x-request-id')?.trim();
    return supplied && supplied.length <= 128 ? supplied : randomUUID();
  }

  private logException(
    exception: unknown,
    request: Request,
    requestId: string,
    appError: AppErrorPayload,
  ): void {
    const errorName = exception instanceof Error ? exception.name : 'unknown';
    const stack = exception instanceof Error ? exception.stack : undefined;

    this.logger.error(
      `requestId=${requestId} method=${request.method} path=${request.path} code=${appError.code} source=${appError.source} error=${errorName}`,
      stack,
    );
  }
}
