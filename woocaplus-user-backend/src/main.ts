import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import helmet from 'helmet';
import { randomUUID } from 'crypto';

const TRUSTED_ROOT_DOMAIN = 'woocaplus.ir';

function isTrustedWoocaplusOrigin(origin: string) {
  try {
    const requestedUrl = new URL(origin);
    const hostname = requestedUrl.hostname.toLowerCase().replace(/\.$/, '');
    return (
      ['http:', 'https:'].includes(requestedUrl.protocol) &&
      (hostname === TRUSTED_ROOT_DOMAIN ||
        hostname.endsWith(`.${TRUSTED_ROOT_DOMAIN}`))
    );
  } catch {
    return false;
  }
}

export function isAllowedCorsOrigin(origin: string, allowedOrigins: string[]) {
  if (isTrustedWoocaplusOrigin(origin)) return true;

  return allowedOrigins.some((allowedOrigin) => {
    if (allowedOrigin === origin) return true;

    if (!allowedOrigin.includes('*.')) return false;

    try {
      const requestedUrl = new URL(origin);
      const allowedUrl = new URL(allowedOrigin.replace('*.', 'wildcard.'));
      const rootDomain = allowedUrl.hostname.replace(/^wildcard\./, '');

      return (
        requestedUrl.protocol === allowedUrl.protocol &&
        requestedUrl.port === allowedUrl.port &&
        requestedUrl.hostname.endsWith(`.${rootDomain}`)
      );
    } catch {
      return false;
    }
  });
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: false,
      },
    }),
  );

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use((req, res, next) => {
    const suppliedId = req.header('x-request-id');
    const requestId =
      suppliedId && /^[A-Za-z0-9_-]{8,128}$/.test(suppliedId)
        ? suppliedId
        : randomUUID();
    req.headers['x-request-id'] = requestId;
    res.setHeader('X-Request-Id', requestId);
    next();
  });

  app.useGlobalFilters(new AllExceptionsFilter());

  const allowedOrigins = (
    process.env.CORS_ALLOWED_ORIGINS ||
    'http://localhost:3000,http://localhost:3001,http://localhost:3002'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || isAllowedCorsOrigin(origin, allowedOrigins))
        return callback(null, true);
      console.warn(`[CORS] Rejected origin: ${origin}`);
      return callback(new Error(`CORS origin is not allowed: ${origin}`));
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders:
      'Content-Type,Authorization,Idempotency-Key,x-api-token,X-Timestamp,X-Nonce,X-Signature,X-Site-Url,X-Request-Id',
    credentials: true,
  });

  app.setGlobalPrefix('api');

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`🚀 Server running on http://localhost:${port}/api`);
}
if (require.main === module) {
  void bootstrap();
}
