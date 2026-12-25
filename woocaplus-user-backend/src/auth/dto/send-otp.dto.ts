import { IsString, Matches, IsOptional, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { normalizeIranMobile } from '../../common/utils/iran-mobile.util';

export class SendOtpDto {
  @Transform(({ value }) => normalizeIranMobile(value))
  @IsString()
  @Matches(/^09[0-9]{9}$/, { message: 'شماره موبایل معتبر نیست' })
  mobile: string;

  @IsOptional()
  @IsString()
  @MaxLength(20) // ← پورپوز میتونه طولانی باشه
  purpose?: string;
}
