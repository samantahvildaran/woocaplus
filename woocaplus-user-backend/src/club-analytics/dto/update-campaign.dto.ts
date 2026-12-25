import {
  IsISO8601,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { CAMPAIGN_STATUSES, CAMPAIGN_TYPES } from './create-campaign.dto';

export class UpdateCampaignDto {
  @IsOptional()
  @IsString({ message: 'عنوان کمپین باید متن باشد' })
  @MaxLength(250, {
    message: 'عنوان کمپین نمی‌تواند بیشتر از ۲۵۰ کاراکتر باشد',
  })
  title?: string;

  @IsOptional()
  @IsIn(CAMPAIGN_TYPES, { message: 'نوع کمپین معتبر نیست' })
  type?: 'festival' | 'birthday' | 'promotion' | 'custom';

  @IsOptional()
  @IsISO8601({}, { message: 'تاریخ شروع کمپین معتبر نیست' })
  startAt?: string;

  @IsOptional()
  @IsISO8601({}, { message: 'تاریخ پایان کمپین معتبر نیست' })
  endAt?: string;

  @IsOptional()
  @IsUUID('4', { message: 'شناسه مناسبت معتبر نیست' })
  occasionId?: string | null;

  @IsOptional()
  @IsString({ message: 'توضیحات کمپین باید متن باشد' })
  description?: string | null;

  @IsOptional()
  @IsIn(CAMPAIGN_STATUSES, { message: 'وضعیت کمپین معتبر نیست' })
  status?: 'draft' | 'active' | 'paused' | 'ended';

  @IsOptional()
  @IsObject({ message: 'متادیتای کمپین معتبر نیست' })
  metadata?: Record<string, any>;
}
