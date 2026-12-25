import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ClubAnalyticsController } from './club-analytics.controller';
import { ClubAnalyticsService } from './club-analytics.service';
import { OrderLineItemsService } from './order-line-items.service';
import { CategoryRepurchaseSetting } from './entities/category-repurchase-setting.entity';
import { OrderLineItem } from './entities/order-line-item.entity';
import { Occasion } from './entities/occasion.entity';
import { Campaign } from './entities/campaign.entity';
import { CampaignGrant } from './entities/campaign-grant.entity';
import { SiteSession } from './entities/site-session.entity';
import { AbandonedCart } from './entities/abandoned-cart.entity';
import { LoyaltySettings } from '../loyalty/entities/loyalty-settings.entity';
import { LoyaltyTier } from '../loyalty/entities/loyalty-tier.entity';
import { Customer } from '../customers/entities/customer.entity';
import { Order } from '../customers/entities/order.entity';
import { Product } from '../products/entities/product.entity';
import { PluginModule } from '../plugin/plugin.module';
import { SecurityModule } from '../security/security.module';
import { SignatureGuard } from '../security/guards/signature.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CategoryRepurchaseSetting,
      OrderLineItem,
      Occasion,
      Campaign,
      CampaignGrant,
      SiteSession,
      AbandonedCart,
      LoyaltySettings,
      LoyaltyTier,
      Customer,
      Order,
      Product,
    ]),
    JwtModule.register({}),
    forwardRef(() => PluginModule),
    SecurityModule,
  ],
  controllers: [ClubAnalyticsController],
  providers: [ClubAnalyticsService, OrderLineItemsService, SignatureGuard],
  exports: [ClubAnalyticsService, OrderLineItemsService],
})
export class ClubAnalyticsModule {}
