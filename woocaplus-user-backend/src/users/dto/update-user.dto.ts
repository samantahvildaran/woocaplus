import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateUserDto } from './create-user.dto';

export class UpdateUserDto extends PartialType(
  OmitType(CreateUserDto, [
    'username',
    'mobile',
    'password',
    'planSlug',
    'billingCycle',
  ] as const),
) {}
