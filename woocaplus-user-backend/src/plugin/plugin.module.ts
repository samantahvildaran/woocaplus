import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { PluginService } from './plugin.service';
import { PluginController } from './plugin.controller';
import { ApiToken } from './entities/api-token.entity';
import { SiteKeys } from './entities/site-keys.entity';
import { UsersModule } from '../users/users.module';
import { Customer } from '../customers/entities/customer.entity';
import { Order } from '../customers/entities/order.entity';
import { Product } from '../products/entities/product.entity';
import { SecurityModule } from '../security/security.module';
import { SignatureGuard } from '../security/guards/signature.guard';
import { LoyaltyModule } from '../loyalty/loyalty.module';
import { SyncModule } from '../sync/sync.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ApiToken, SiteKeys, Customer, Order, Product]),
    UsersModule,
    SecurityModule,
    HttpModule,
    forwardRef(() => LoyaltyModule),
    forwardRef(() => SyncModule),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get('JWT_SECRET'),
        signOptions: { expiresIn: '7d' },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [PluginController],
  providers: [PluginService, SignatureGuard],
  exports: [PluginService],
})
export class PluginModule {}
