import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  if (process.env.SYNC_WORKER_ENABLED !== 'true')
    throw new Error('SYNC_WORKER_ENABLED must be true');
  const app = await NestFactory.createApplicationContext(AppModule);
  app.enableShutdownHooks();
}

void bootstrap();
