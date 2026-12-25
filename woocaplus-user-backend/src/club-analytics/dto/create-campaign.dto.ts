import {
  IsISO8601,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export const CAMPAIGN_TYPES = [
  'festival',
  'birthday',
  'promotion',
  'custom',
] as const;

export const CAMPAIGN_STATUSES = [
  'draft',
  'active',
  'paused',
  'ended',
] as const;

export class CreateCampaignDto {
  @IsString({ message: 'عنوان کمپین باید متن باشد' })
  @MaxLength(250, {
    message: 'عنوان کمپین نمی‌تواند بیشتر از ۲۵۰ کاراکتر باشد',
  })
  title: string;

  @IsOptional()
  @IsIn(CAMPAIGN_TYPES, { message: 'نوع کمپین معتبر نیست' })
  type?: 'festival' | 'birthday' | 'promotion' | 'custom';

  @IsISO8601({}, { message: 'تاریخ شروع کمپین معتبر نیست' })
  startAt: string;

  @IsISO8601({}, { message: 'تاریخ پایان کمپین معتبر نیست' })
  endAt: string;

  @IsOptional()
  @IsUUID('4', { message: 'شناسه مناسبت معتبر نیست' })
  occasionId?: string;

  @IsOptional()
  @IsString({ message: 'توضیحات کمپین باید متن باشد' })
  description?: string;

  @IsOptional()
  @IsIn(CAMPAIGN_STATUSES, { message: 'وضعیت کمپین معتبر نیست' })
  status?: 'draft' | 'active' | 'paused' | 'ended';

  @IsOptional()
  @IsObject({ message: 'متادیتای کمپین معتبر نیست' })
  metadata?: Record<string, any>;
}
