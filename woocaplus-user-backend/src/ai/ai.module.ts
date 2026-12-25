import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { Chat } from './entities/chat.entity';
import { Message } from './entities/message.entity';
import { Customer } from '../customers/entities/customer.entity';
import { Order } from '../customers/entities/order.entity';
import { Product } from '../products/entities/product.entity';
import { DailySuggestion } from './entities/daily-suggestion.entity';
import { UsersModule } from '../users/users.module';
import { CommonModule } from '../common/common.module';
import { WalletModule } from '../wallet/wallet.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Chat,
      Message,
      Customer,
      Order,
      Product,
      DailySuggestion,
    ]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get('JWT_SECRET'),
        signOptions: { expiresIn: '7d' },
      }),
      inject: [ConfigService],
    }),
    UsersModule,
    CommonModule,
    WalletModule,
  ],
  controllers: [AiController],
  providers: [AiService],
  exports: [AiService],
})
export class AiModule {}
