import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { Product } from './entities/product.entity';
import { PluginModule } from '../plugin/plugin.module';
import { SecurityModule } from '../security/security.module';
import { SignatureGuard } from '../security/guards/signature.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product]),
    forwardRef(() => PluginModule), // ← forwardRef
    SecurityModule,
  ],
  controllers: [ProductsController],
  providers: [ProductsService, SignatureGuard],
  exports: [ProductsService],
})
export class ProductsModule {}
