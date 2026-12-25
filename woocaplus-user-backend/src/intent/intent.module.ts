import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IntentController } from './intent.controller';
import { IntentRule } from './entities/intent-rule.entity';
import { IntentService } from './intent.service';
import { IntentExecution } from './entities/intent-execution.entity';
import { IntentOffer } from './entities/intent-offer.entity';
import { ClubAnalyticsModule } from '../club-analytics/club-analytics.module';
import { PluginModule } from '../plugin/plugin.module';
import { AbandonedCart } from '../club-analytics/entities/abandoned-cart.entity';

@Module({
  imports: [
    JwtModule.register({ secret: process.env.JWT_SECRET }),
    TypeOrmModule.forFeature([
      IntentRule,
      IntentExecution,
      IntentOffer,
      AbandonedCart,
    ]),
    ClubAnalyticsModule,
    PluginModule,
  ],
  controllers: [IntentController],
  providers: [IntentService],
})
export class IntentModule {}
