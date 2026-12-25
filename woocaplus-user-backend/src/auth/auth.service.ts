import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { PlansService } from '../plans/plans.service';
import { PluginService } from '../plugin/plugin.service';
import { SmsService } from '../sms/sms.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { User } from '../users/entities/user.entity';
import {
  BillingCycle,
  PaymentStatus,
  UserStatus,
} from '../users/entities/user.entity';
import { getPlanDurationDays } from '../common/utils/plan-duration.util';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private plansService: PlansService,
    private pluginService: PluginService,
    private smsService: SmsService,
  ) {}

  private splitFullName(fullName: string): {
    firstName: string;
    familyName: string;
  } {
    const cleaned = fullName.trim().replace(/\s+/g, ' ');
    const parts = cleaned.split(' ').filter(Boolean);
    const firstName = parts[0] || '';
    const familyName = parts.slice(1).join(' ');
    return { firstName, familyName };
  }

  async checkRegisterAvailability(mobile: string, email?: string) {
    const mobileUser = await this.usersService.findByMobile(mobile);
    if (mobileUser) {
      throw new ConflictException('این شماره موبایل قبلاً ثبت شده است');
    }

    if (email) {
      const exists = await this.usersService.findByEmail(email);
      if (exists) {
        throw new ConflictException('این ایمیل قبلاً ثبت شده است');
      }
    }

    return { available: true };
  }

  async register(registerDto: RegisterDto) {
    // fullName -> firstName/familyName
    if (registerDto.fullName?.trim()) {
      const { firstName, familyName } = this.splitFullName(
        registerDto.fullName,
      );
      registerDto.firstName = firstName;
      registerDto.familyName = familyName;
    }

    const firstName = registerDto.firstName?.trim() || '';
    const familyName = registerDto.familyName?.trim() || '';

    if (!firstName || !familyName) {
      throw new BadRequestException(
        'لطفاً نام و نام خانوادگی را با فاصله وارد کنید',
      );
    }
    if (firstName.length < 2) {
      throw new BadRequestException('نام باید حداقل ۲ کاراکتر باشد');
    }
    if (familyName.length < 2) {
      throw new BadRequestException('نام خانوادگی باید حداقل ۲ کاراکتر باشد');
    }

    // الزام تایید OTP قبل از ثبت نام
    const otpVerified = await this.smsService.verifyOtp(
      registerDto.mobile,
      registerDto.otp,
      'register',
    );

    if (!otpVerified) {
      throw new BadRequestException('کد تایید اشتباه یا منقضی شده است');
    }

    const plan = await this.plansService.findBySlug(registerDto.planSlug);

    const planPrice =
      registerDto.billingCycle === BillingCycle.YEARLY
        ? plan.yearlyPrice
        : plan.monthlyPrice;

    const planStartDate = new Date();
    const planEndDate = new Date();
    planEndDate.setDate(
      planEndDate.getDate() +
        getPlanDurationDays(plan.durationDays, registerDto.billingCycle),
    );

    const userData = {
      ...registerDto,
      plan,
      planId: plan.id,
      planPrice,
      planStartDate,
      planEndDate,
      paymentStatus:
        planPrice === 0 ? PaymentStatus.PAID : PaymentStatus.PENDING,
      mobileValidated: true,
      // پلن پایه فقط یک‌بار — از ثبت‌نام مصرف می‌شود
      hasUsedDemoPlan: plan.slug === 'demo-10-days' || planPrice === 0,
    };

    const exists = await this.usersService.checkExists(
      registerDto.mobile,
      registerDto.email,
    );

    if (exists) {
      throw new ConflictException('شماره موبایل یا ایمیل قبلاً ثبت شده است');
    }

    const user = await this.usersService.create(userData);

    const apiToken = await this.pluginService.generateToken(user.id);

    this.smsService.sendWelcome(user.mobile, user.firstName).catch((err) => {
      console.error('Welcome SMS failed:', err.message);
    });

    const tokens = await this.generateTokens(user);

    return {
      message: 'ثبت نام با موفقیت انجام شد',
      user: this.sanitizeUser(user),
      apiToken: apiToken.token,
      ...tokens,
    };
  }

  async login(loginDto: LoginDto) {
    const { username, mobile, password, rememberMe } = loginDto;

    let user: User | null = null;

    if (username) {
      user = await this.usersService.findByUsername(username);
    } else if (mobile) {
      user = await this.usersService.findByMobile(mobile);
    }

    if (!user) {
      throw new UnauthorizedException(
        'نام کاربری/موبایل یا رمز عبور اشتباه است',
      );
    }

    const now = new Date();
    if (user.loginLockedUntil && user.loginLockedUntil > now) {
      const retryAfter = Math.ceil(
        (user.loginLockedUntil.getTime() - now.getTime()) / 1000,
      );
      throw new HttpException(
        { message: 'ورود برای این شماره موقتاً مسدود است', retryAfter },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      const failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      const loginLockedUntil =
        failedLoginAttempts >= 3
          ? new Date(now.getTime() + 5 * 60 * 1000)
          : null;
      await this.usersService.update(user.id, {
        failedLoginAttempts: loginLockedUntil ? 0 : failedLoginAttempts,
        loginLockedUntil,
      });
      if (loginLockedUntil) {
        throw new HttpException(
          { message: 'به‌دلیل ۳ تلاش ناموفق، ورود ۵ دقیقه مسدود شد', retryAfter: 300 },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      throw new UnauthorizedException(
        'نام کاربری/موبایل یا رمز عبور اشتباه است',
      );
    }

    if (user.failedLoginAttempts || user.loginLockedUntil) {
      await this.usersService.update(user.id, {
        failedLoginAttempts: 0,
        loginLockedUntil: null,
      });
    }

    await this.usersService.updateLastLogin(user.id);

    const tokens = await this.generateTokens(user, !!rememberMe);
    const apiToken = await this.pluginService.getOrCreateToken(user.id);

    return {
      message: 'ورود با موفقیت انجام شد',
      user: this.sanitizeUser(user),
      apiToken: apiToken.token,
      ...tokens,
    };
  }

  async logout(userId: string) {
    await this.usersService.removeRefreshToken(userId);

    return {
      message: 'با موفقیت خارج شدید',
    };
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.usersService.findById(userId);

    const isPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password,
    );

    if (!isPasswordValid) {
      throw new BadRequestException('رمز عبور فعلی اشتباه است');
    }

    await this.usersService.update(userId, { password: newPassword });

    return {
      message: 'رمز عبور با موفقیت تغییر یافت',
    };
  }

  async sendOtp(mobile: string, purpose: string = 'register') {
    const result = await this.smsService.sendOtp(mobile, purpose);

    return {
      message: 'کد تایید با موفقیت ارسال شد',
      expiresIn: result.expiresIn,
      cooldownIn: result.cooldownIn,
    };
  }

  async verifyOtp(mobile: string, otp: string, purpose: string = 'register') {
    const status = await this.smsService.verifyOtpStatus(
      mobile,
      otp,
      purpose,
      false,
    );

    if (status !== 'verified') {
      const messages = {
        expired: 'کد تایید منقضی شده است',
        invalid: 'کد تایید اشتباه است',
        locked: 'تعداد تلاش‌های ناموفق بیش از حد مجاز است',
      };
      throw new BadRequestException(messages[status]);
    }

    return {
      message: 'کد تایید معتبر است',
      verified: true,
    };
  }

  async forgotPassword(mobile: string) {
    const user = await this.usersService.findByMobile(mobile);

    if (!user) {
      throw new BadRequestException('کاربری با این شماره یافت نشد');
    }

    return this.sendOtp(mobile, 'forgot-password');
  }

  async resetPassword(mobile: string, otp: string, newPassword: string) {
    const isValid = await this.smsService.verifyOtp(
      mobile,
      otp,
      'forgot-password',
    );

    if (!isValid) {
      throw new BadRequestException('کد تایید اشتباه یا منقضی شده است');
    }

    const user = await this.usersService.findByMobile(mobile);

    if (!user) {
      throw new BadRequestException('کاربر یافت نشد');
    }

    await this.usersService.update(user.id, {
      password: newPassword,
      mobileValidated: true,
    });

    return {
      message: 'رمز عبور با موفقیت تغییر یافت',
    };
  }

  async getProfile(authHeader: string) {
    try {
      const token = authHeader?.replace('Bearer ', '');

      if (!token) {
        throw new UnauthorizedException('توکن نامعتبر است');
      }

      const decoded = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET,
      });

      const user = await this.usersService.findById(decoded.sub);
      const apiToken = await this.pluginService.getActiveToken(user.id);

      return {
        user: {
          ...this.sanitizeUser(user),
          apiToken: apiToken?.token || null,
        },
      };
    } catch (error) {
      throw new UnauthorizedException('لطفا دوباره وارد شوید');
    }
  }

  private async generateTokens(user: any, rememberMe: boolean = false) {
    const payload = {
      sub: user.id,
      username: user.username,
      mobile: user.mobile,
      plan: user.plan?.slug,
    };

    const accessTokenExpiresIn = rememberMe ? '30d' : '7d';

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: accessTokenExpiresIn,
      secret: process.env.JWT_SECRET,
    });

    const refreshToken = this.jwtService.sign(payload, {
      expiresIn: '30d',
      secret: process.env.JWT_REFRESH_SECRET,
    });

    await this.usersService.updateRefreshToken(user.id, refreshToken);

    return {
      accessToken,
      refreshToken,
    };
  }

  private sanitizeUser(user: any) {
    const { password, refreshToken, otpCode, otpExpiresAt, ...sanitizedUser } =
      user;

    return sanitizedUser;
  }
}
