import { Module, forwardRef } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SyncService } from './sync.service';
import { SyncController } from './sync.controller';
import { PluginModule } from '../plugin/plugin.module';
import { LoyaltyModule } from '../loyalty/loyalty.module';
import { Customer } from '../customers/entities/customer.entity';
import { Order } from '../customers/entities/order.entity';
import { Product } from '../products/entities/product.entity';
import { SyncState } from './entities/sync-state.entity';
import { SyncRun } from './entities/sync-run.entity';
import { SyncQueueService } from './sync-queue.service';
import { SyncWorkerService } from './sync-worker.service';
import { OperationalSyncService } from './operational-sync.service';
import { SyncMetricsService } from './sync-metrics.service';
import { RetentionService } from './retention.service';
import { ClubAnalyticsModule } from '../club-analytics/club-analytics.module';

@Module({
  imports: [
    ScheduleModule,
    HttpModule.register({
      timeout: 30000,
      maxRedirects: 5,
    }),
    TypeOrmModule.forFeature([Customer, Order, Product, SyncState, SyncRun]),
    forwardRef(() => PluginModule),
    forwardRef(() => LoyaltyModule),
    forwardRef(() => ClubAnalyticsModule),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get('JWT_SECRET'),
        signOptions: { expiresIn: '7d' },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [SyncController],
  providers: [
    SyncService,
    SyncQueueService,
    SyncWorkerService,
    OperationalSyncService,
    SyncMetricsService,
    RetentionService,
  ],
  exports: [
    SyncQueueService,
    SyncMetricsService,
    SyncService,
    OperationalSyncService,
  ],
})
export class SyncModule {}
