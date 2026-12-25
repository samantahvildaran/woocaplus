import {
  IsString,
  Matches,
  MinLength,
  MaxLength,
  IsOptional,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { normalizeIranMobile } from '../../common/utils/iran-mobile.util';

export class VerifyOtpDto {
  @Transform(({ value }) => normalizeIranMobile(value))
  @IsString()
  @Matches(/^09[0-9]{9}$/, { message: 'شماره موبایل معتبر نیست' })
  mobile: string;

  @IsString()
  @Transform(({ value }) =>
    String(value ?? '')
      .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
      .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))),
  )
  @MinLength(4)
  @MaxLength(4)
  otp: string;

  @IsOptional()
  @IsString()
  purpose?: string;
}
