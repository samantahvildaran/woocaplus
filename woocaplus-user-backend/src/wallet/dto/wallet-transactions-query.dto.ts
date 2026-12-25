import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import {
  TransactionType,
  WalletTransactionStatus,
} from '../entities/wallet-transaction.entity';

export class WalletTransactionsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'شماره صفحه باید عدد صحیح باشد' })
  @Min(1, { message: 'شماره صفحه نمی‌تواند کمتر از ۱ باشد' })
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'تعداد نتایج باید عدد صحیح باشد' })
  @Min(1, { message: 'تعداد نتایج نمی‌تواند کمتر از ۱ باشد' })
  @Max(100, { message: 'تعداد نتایج نمی‌تواند بیشتر از ۱۰۰ باشد' })
  limit: number = 20;

  @IsOptional()
  @IsIn([...Object.values(TransactionType), 'reward', 'coupon', 'order'], {
    message: 'نوع تراکنش معتبر نیست',
  })
  type?: TransactionType | 'reward' | 'coupon' | 'order';

  @IsOptional()
  @IsEnum(WalletTransactionStatus, {
    message: 'وضعیت تراکنش معتبر نیست',
  })
  status?: WalletTransactionStatus;

  @IsOptional()
  @IsString({ message: 'عبارت جست‌وجو معتبر نیست' })
  search?: string;

  @IsOptional()
  @IsDateString({}, { message: 'تاریخ شروع معتبر نیست' })
  startDate?: string;

  @IsOptional()
  @IsDateString({}, { message: 'تاریخ پایان معتبر نیست' })
  endDate?: string;

  @IsOptional()
  @IsString({ message: 'شناسه سفارش معتبر نیست' })
  orderId?: string;
}
