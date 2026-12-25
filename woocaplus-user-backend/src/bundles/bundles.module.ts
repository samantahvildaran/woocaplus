import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SmartBundle } from './entities/smart-bundle.entity';
import { BundlesController } from './bundles.controller';
import { BundlesService } from './bundles.service';
import { PluginModule } from '../plugin/plugin.module';
import { Product } from '../products/entities/product.entity';

@Module({
  imports: [
    JwtModule.register({ secret: process.env.JWT_SECRET }),
    TypeOrmModule.forFeature([SmartBundle, Product]),
    PluginModule,
  ],
  controllers: [BundlesController],
  providers: [BundlesService],
})
export class BundlesModule {}
