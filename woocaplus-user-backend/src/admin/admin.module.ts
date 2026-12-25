import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminKeyGuard } from './admin-key.guard';
import { UsersModule } from '../users/users.module';
import { WalletModule } from '../wallet/wallet.module';
import { PlansModule } from '../plans/plans.module';

@Module({
  imports: [UsersModule, WalletModule, PlansModule],
  controllers: [AdminController],
  providers: [AdminKeyGuard],
  exports: [AdminKeyGuard],
})
export class AdminModule {}
