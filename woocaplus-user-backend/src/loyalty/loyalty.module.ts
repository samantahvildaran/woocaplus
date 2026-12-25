import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';

import { LoyaltyController } from './loyalty.controller';
import { LoyaltyService } from './loyalty.service';
import { LoyaltyTier } from './entities/loyalty-tier.entity';
import { LoyaltyTierReward } from './entities/loyalty-tier-reward.entity';
import { LoyaltySettings } from './entities/loyalty-settings.entity';
import { Customer } from '../customers/entities/customer.entity';
import { PluginModule } from '../plugin/plugin.module';
import { MarketingSettingsModule } from '../marketing-settings/marketing-settings.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      LoyaltyTier,
      LoyaltyTierReward,
      LoyaltySettings,
      Customer,
    ]),
    JwtModule.register({}),
    forwardRef(() => PluginModule),
    MarketingSettingsModule,
  ],
  controllers: [LoyaltyController],
  providers: [LoyaltyService],
  exports: [LoyaltyService],
})
export class LoyaltyModule {}
