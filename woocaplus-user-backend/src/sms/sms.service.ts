import {
  Injectable,
  HttpException,
  HttpStatus,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosError } from 'axios';
import { createHmac, randomInt } from 'crypto';
import { OtpCode } from './entities/otp.entity';
import { normalizeIranMobile } from '../common/utils/iran-mobile.util';

const DEFAULT_OTP_TTL_SECONDS = 180;
const DEFAULT_RESEND_COOLDOWN_SECONDS = 60;
const DEFAULT_MAX_ATTEMPTS = 5;
const DEFAULT_LOCKOUT_SECONDS = 300;
const DEFAULT_MAX_SENDS_PER_WINDOW = 3;

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly lineNumber: string;
  private readonly otpPatternCode: string;
  private readonly welcomePatternCode: string;
  private readonly broadcastPatternCode: string;
  private readonly otpHashSecret: string;
  private readonly otpTtlSeconds: number;
  private readonly resendCooldownSeconds: number;
  private readonly maxAttempts: number;
  private readonly lockoutSeconds: number;
  private readonly maxSendsPerWindow: number;

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(OtpCode)
    private readonly otpRepository: Repository<OtpCode>,
  ) {
    this.baseUrl =
      this.configService.get<string>('IRANPAYAMAK_BASE_URL')?.trim() ||
      'https://api.iranpayamak.com/ws/v1';
    this.apiKey =
      this.configService.get<string>('IRANPAYAMAK_API_KEY')?.trim() || '';
    this.lineNumber =
      this.configService.get<string>('IRANPAYAMAK_LINE_NUMBER')?.trim() || '';
    this.otpPatternCode =
      this.configService.get<string>('IRANPAYAMAK_OTP_PATTERN_CODE')?.trim() ||
      '';
    this.welcomePatternCode =
      this.configService
        .get<string>('IRANPAYAMAK_WELCOME_PATTERN_CODE')
        ?.trim() || '';
    this.broadcastPatternCode =
      this.configService
        .get<string>('IRANPAYAMAK_BROADCAST_PATTERN_CODE')
        ?.trim() || '';
    this.otpHashSecret =
      this.configService.get<string>('OTP_HASH_SECRET')?.trim() || '';
    this.otpTtlSeconds = this.positiveInt(
      'OTP_TTL_SECONDS',
      DEFAULT_OTP_TTL_SECONDS,
    );
    this.resendCooldownSeconds = this.positiveInt(
      'OTP_RESEND_COOLDOWN_SECONDS',
      DEFAULT_RESEND_COOLDOWN_SECONDS,
    );
    this.maxAttempts = this.positiveInt(
      'OTP_MAX_ATTEMPTS',
      DEFAULT_MAX_ATTEMPTS,
    );
    this.lockoutSeconds = this.positiveInt(
      'OTP_LOCKOUT_SECONDS',
      DEFAULT_LOCKOUT_SECONDS,
    );
    this.maxSendsPerWindow = this.positiveInt(
      'OTP_MAX_SENDS_PER_WINDOW',
      DEFAULT_MAX_SENDS_PER_WINDOW,
    );
  }

  async sendOtp(
    mobile: string,
    purpose = 'register',
  ): Promise<{ success: true; expiresIn: number; cooldownIn: number }> {
    const normalizedMobile = this.requireMobile(mobile);
    this.requireOtpConfiguration();
    const existing = await this.otpRepository.findOne({
      where: { mobile: normalizedMobile, purpose },
    });
    const now = new Date();
    if (existing?.sendLockedUntil && existing.sendLockedUntil > now) {
      const retryAfter = Math.ceil(
        (existing.sendLockedUntil.getTime() - now.getTime()) / 1000,
      );
      throw new HttpException(
        { message: 'ارسال پیامک برای این شماره موقتاً مسدود است', retryAfter },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (existing?.lastSentAt) {
      const retryAfter =
        this.resendCooldownSeconds -
        Math.floor((now.getTime() - existing.lastSentAt.getTime()) / 1000);
      if (retryAfter > 0) {
        throw new HttpException(
          { message: 'لطفاً کمی صبر کنید و دوباره تلاش کنید', retryAfter },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    const code = this.generateOtpCode();
    const accepted = await this.sendPatternSms({
      mobile: normalizedMobile,
      patternCode: this.otpPatternCode,
      vars: { code },
    });
    if (!accepted)
      throw new ServiceUnavailableException(
        'ارسال پیامک ناموفق بود؛ لطفاً دوباره تلاش کنید',
      );

    const expiresAt = new Date(now.getTime() + this.otpTtlSeconds * 1000);
    const windowExpired =
      !existing?.sendWindowStartedAt ||
      now.getTime() - existing.sendWindowStartedAt.getTime() >=
        this.lockoutSeconds * 1000;
    const sendCount = windowExpired ? 1 : (existing?.sendCount || 0) + 1;
    const sendLockedUntil =
      sendCount >= this.maxSendsPerWindow
        ? new Date(now.getTime() + this.lockoutSeconds * 1000)
        : null;
    await this.otpRepository.save({
      ...(existing ?? {}),
      mobile: normalizedMobile,
      purpose,
      codeHash: this.hashOtp(code),
      expiresAt,
      used: false,
      attemptCount: 0,
      lastSentAt: now,
      sendCount,
      sendWindowStartedAt: windowExpired
        ? now
        : existing?.sendWindowStartedAt,
      sendLockedUntil,
      verifyLockedUntil: null,
    });
    return {
      success: true,
      expiresIn: this.otpTtlSeconds,
      cooldownIn: this.resendCooldownSeconds,
    };
  }

  async verifyOtp(
    mobile: string,
    code: string,
    purpose = 'register',
    markUsed = true,
  ): Promise<boolean> {
    return (
      (await this.verifyOtpStatus(mobile, code, purpose, markUsed)) ===
      'verified'
    );
  }

  async verifyOtpStatus(
    mobile: string,
    code: string,
    purpose = 'register',
    markUsed = true,
  ): Promise<'verified' | 'expired' | 'invalid' | 'locked'> {
    const normalizedMobile = normalizeIranMobile(mobile);
    if (!normalizedMobile || !/^\d{4}$/.test(code)) return 'invalid';
    const otp = await this.otpRepository.findOne({
      where: { mobile: normalizedMobile, purpose, used: false },
    });
    if (!otp || !otp.codeHash) return 'invalid';
    const now = new Date();
    if (otp.verifyLockedUntil && otp.verifyLockedUntil > now) return 'locked';
    if (now > otp.expiresAt) {
      await this.otpRepository.save({ ...otp, used: true });
      return 'expired';
    }
    if (otp.attemptCount >= this.maxAttempts) {
      otp.attemptCount = 0;
      otp.verifyLockedUntil = null;
      await this.otpRepository.save(otp);
    }
    if (this.hashOtp(code) !== otp.codeHash) {
      const attemptCount = otp.attemptCount + 1;
      await this.otpRepository.save({
        ...otp,
        attemptCount,
        verifyLockedUntil:
          attemptCount >= this.maxAttempts
            ? new Date(now.getTime() + this.lockoutSeconds * 1000)
            : null,
      });
      return attemptCount >= this.maxAttempts ? 'locked' : 'invalid';
    }
    if (markUsed)
      await this.otpRepository.save({
        ...otp,
        used: true,
        attemptCount: 0,
        verifyLockedUntil: null,
      });
    return 'verified';
  }

  async sendWelcome(mobile: string, username: string): Promise<boolean> {
    if (!this.hasSmsCredentials() || !this.welcomePatternCode) return false;
    return this.sendPatternSms({
      mobile,
      patternCode: this.welcomePatternCode,
      vars: { name: username },
    });
  }

  async sendBroadcast(mobile: string, message: string): Promise<boolean> {
    if (!this.hasSmsCredentials() || !this.broadcastPatternCode) {
      throw new ServiceUnavailableException('سرویس پیامک پیکربندی نشده است');
    }
    return this.sendPatternSms({
      mobile,
      patternCode: this.broadcastPatternCode,
      vars: { message },
    });
  }

  private async sendPatternSms(input: {
    mobile: string;
    patternCode: string;
    vars: Record<string, string>;
  }): Promise<boolean> {
    if (!this.hasSmsCredentials() || !input.patternCode) return false;
    const recipient = this.requireMobile(input.mobile);
    const body = {
      code: input.patternCode,
      recipient,
      attributes: input.vars,
      line_number: this.lineNumber,
      number_format: 'english',
    };
    const maxAttempts = 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        const response = await axios.post(`${this.baseUrl}/sms/pattern`, body, {
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'Api-Key': this.apiKey,
          },
          timeout: 15_000,
        });
        if (this.providerAccepted(response.data)) {
          this.logger.log(
            `SMS accepted by provider. pattern=${input.patternCode}`,
          );
          return true;
        }
        this.logger.warn(
          `SMS rejected by provider. status=${String(response.data?.status ?? 'unknown')}`,
        );
        return false;
      } catch (error) {
        const retryable = this.isRetryable(error);
        this.logAxiosError(
          `SMS provider request failed (attempt ${attempt}/${maxAttempts})`,
          error,
        );
        if (!retryable || attempt === maxAttempts) return false;
      }
    }
    return false;
  }

  private providerAccepted(data: unknown): boolean {
    if (!data || typeof data !== 'object') return false;
    const result = data as Record<string, unknown>;
    return (
      result.status === 'success' ||
      result.success === true ||
      result.status === 1
    );
  }

  private requireOtpConfiguration(): void {
    if (
      !this.hasSmsCredentials() ||
      !this.otpPatternCode ||
      !this.otpHashSecret
    ) {
      this.logger.error('OTP provider configuration is incomplete');
      throw new ServiceUnavailableException('سرویس پیامک پیکربندی نشده است');
    }
  }

  private hasSmsCredentials(): boolean {
    return Boolean(this.apiKey && this.lineNumber);
  }
  private requireMobile(mobile: string): string {
    const normalized = normalizeIranMobile(mobile);
    if (!normalized)
      throw new ServiceUnavailableException('شماره موبایل معتبر نیست');
    return normalized;
  }
  private hashOtp(code: string): string {
    return createHmac('sha256', this.otpHashSecret).update(code).digest('hex');
  }
  private generateOtpCode(): string {
    return randomInt(1000, 10000).toString();
  }
  private positiveInt(name: string, fallback: number): number {
    const value = Number(this.configService.get<string>(name));
    return Number.isInteger(value) && value > 0 ? value : fallback;
  }
  private async deleteExpiredCodes(): Promise<void> {
    await this.otpRepository.delete({ expiresAt: LessThan(new Date()) });
  }
  private isRetryable(error: unknown): boolean {
    if (!axios.isAxiosError(error)) return false;
    const status = error.response?.status;
    return (
      !status ||
      status >= 500 ||
      status === 429 ||
      error.code === 'ECONNABORTED'
    );
  }
  private logAxiosError(title: string, error: unknown): void {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      this.logger.error(
        `${title}. status=${axiosError.response?.status ?? 'none'} code=${axiosError.code ?? 'none'}`,
      );
    } else
      this.logger.error(
        `${title}. message=${error instanceof Error ? error.message : 'unknown'}`,
      );
  }
}
