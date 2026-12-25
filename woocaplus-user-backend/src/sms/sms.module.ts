import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SmsService } from './sms.service';
import { OtpCode } from './entities/otp.entity';

@Module({
  imports: [TypeOrmModule.forFeature([OtpCode])],
  providers: [SmsService],
  exports: [SmsService],
})
export class SmsModule {}
