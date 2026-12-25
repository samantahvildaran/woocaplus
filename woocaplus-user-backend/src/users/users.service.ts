import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(data: Partial<User>): Promise<User> {
    if (data.username) {
      const existingUsername = await this.usersRepository.findOne({
        where: { username: data.username },
      });
      if (existingUsername)
        throw new ConflictException('این نام کاربری قبلاً ثبت شده است');
    }

    const existingMobile = await this.usersRepository.findOne({
      where: { mobile: data.mobile },
    });
    if (existingMobile)
      throw new ConflictException('این شماره موبایل قبلاً ثبت شده است');

    if (data.email) {
      const existingEmail = await this.usersRepository.findOne({
        where: { email: data.email },
      });
      if (existingEmail)
        throw new ConflictException('این ایمیل قبلاً ثبت شده است');
    }

    if (data.password) data.password = await bcrypt.hash(data.password, 10);

    const user = this.usersRepository.create(data);
    return this.usersRepository.save(user);
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { username } });
  }

  async findByMobile(mobile: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { mobile } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  // برای endpoint /auth/check
  async checkExists(mobile?: string, email?: string): Promise<boolean> {
    if (mobile) {
      const m = await this.findByMobile(mobile);
      if (m) return true;
    }
    if (email) {
      const e = await this.findByEmail(email);
      if (e) return true;
    }
    return false;
  }

  async findById(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('کاربر یافت نشد');
    return user;
  }

  async findAll(): Promise<User[]> {
    return this.usersRepository.find();
  }

  async update(id: string, data: Partial<User>): Promise<User> {
    await this.findById(id);
    await this.assertNoDuplicates(id, data);

    const payload: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      if (value === undefined) continue;
      // relationها را در update ست نکن — TypeORM با eager plan مقدار planId را برمی‌گرداند
      if (key === 'plan' || key === 'customers') continue;
      payload[key] = value;
    }

    if (typeof payload.password === 'string') {
      payload.password = await bcrypt.hash(payload.password, 10);
    }

    if (payload.planId !== undefined) {
      payload.planId = Number(payload.planId);
    }

    try {
      if (Object.keys(payload).length > 0) {
        await this.usersRepository.update(id, payload);
      }
      return this.findById(id);
    } catch (err: any) {
      if (err?.code === '23505') {
        throw new ConflictException(
          'این اطلاعات قبلاً برای کاربر دیگری ثبت شده است',
        );
      }
      throw err;
    }
  }

  private async assertNoDuplicates(
    userId: string,
    data: Partial<User>,
  ): Promise<void> {
    const uniqueFields: { field: keyof User; message: string }[] = [
      { field: 'mobile', message: 'این شماره موبایل قبلاً ثبت شده است' },
      { field: 'email', message: 'این ایمیل قبلاً ثبت شده است' },
      { field: 'username', message: 'این نام کاربری قبلاً ثبت شده است' },
      {
        field: 'companyNationalId',
        message: 'این شناسه ملی قبلاً ثبت شده است',
      },
      {
        field: 'registrationNumber',
        message: 'این شماره ثبت قبلاً استفاده شده است',
      },
      {
        field: 'companyPhone',
        message: 'این تلفن شرکت قبلاً ثبت شده است',
      },
      { field: 'postalCode', message: 'این کد پستی قبلاً ثبت شده است' },
    ];

    for (const { field, message } of uniqueFields) {
      const value = data[field];
      if (!value) continue;

      const existing = await this.usersRepository.findOne({
        where: { [field]: value, id: Not(userId) },
      });

      if (existing) {
        throw new ConflictException(message);
      }
    }
  }

  async remove(id: string): Promise<void> {
    const user = await this.findById(id);
    await this.usersRepository.remove(user);
  }

  async updateRefreshToken(
    userId: string,
    refreshToken: string,
  ): Promise<void> {
    await this.usersRepository.update(userId, {
      refreshToken: refreshToken,
    });
  }

  async removeRefreshToken(userId: string): Promise<void> {
    await this.usersRepository.update(userId, {
      refreshToken: undefined,
    });
  }

  async updateLastLogin(userId: string): Promise<void> {
    await this.usersRepository.update(userId, { lastLoginAt: new Date() });
  }
}
