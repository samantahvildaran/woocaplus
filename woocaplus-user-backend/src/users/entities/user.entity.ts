import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { Plan } from '../../plans/entities/plan.entity';
import { Customer } from '../../customers/entities/customer.entity';

export enum PersonType {
  REAL = 'real',
  LEGAL = 'legal',
}

export enum BillingCycle {
  MONTHLY = 'monthly',
  YEARLY = 'yearly',
}

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  FAILED = 'failed',
  EXPIRED = 'expired',
}

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  BANNED = 'banned',
}

@Entity('users')
@Index(['username'])
@Index(['mobile'])
@Index(['email'])
@Index(['status'])
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ default: 0 })
  failedLoginAttempts: number;

  @Column({ type: 'timestamp with time zone', nullable: true })
  loginLockedUntil: Date | null;

  // ========== فیلدهای ثبت‌نام (مرحله ۱ و ۲) ==========
  @Column({ length: 50 })
  firstName: string;

  @Column({ length: 50 })
  familyName: string;

  // username اکنون اختیاری و غیر یکتا
  @Column({ nullable: true, unique: false, length: 30 })
  username?: string;

  @Column()
  @Exclude()
  password: string;

  @Column({ unique: true, length: 11 })
  mobile: string;

  @Column({ nullable: true, length: 100, unique: true })
  email?: string;

  @Column({ default: false })
  mobileValidated: boolean;

  // ========== نوع شخص ==========
  @Column({
    type: 'enum',
    enum: PersonType,
    default: PersonType.REAL,
  })
  personType: PersonType;

  // ========== فیلدهای حقوقی (unique) ==========
  @Column({ nullable: true, length: 11, unique: true })
  companyNationalId?: string;

  @Column({ nullable: true, length: 50, unique: true })
  registrationNumber?: string;

  @Column({ nullable: true, length: 20, unique: true })
  companyPhone?: string;

  @Column({ nullable: true, length: 10, unique: true })
  postalCode?: string;

  // ========== فیلدهای حقوقی (غیر unique) ==========
  @Column({ nullable: true, length: 100 })
  companyName?: string;

  @Column({ nullable: true, length: 50 })
  companyProvince?: string;

  @Column({ nullable: true, length: 50 })
  companyCity?: string;

  @Column({ nullable: true, type: 'text' })
  companyAddress?: string;

  // ========== اطلاعات تکمیلی پروفایل ==========
  @Column({ nullable: true, length: 10 })
  nationalCode?: string;

  @Column({ nullable: true, length: 2 })
  birthDay?: string;

  @Column({ nullable: true, length: 2 })
  birthMonth?: string;

  @Column({ nullable: true, length: 4 })
  birthYear?: string;

  @Column({ nullable: true, length: 100 })
  businessName?: string;

  @Column({ nullable: true, length: 50 })
  businessType?: string;

  @Column({ nullable: true, length: 50 })
  businessActivity?: string;

  @Column({ nullable: true, length: 50 })
  province?: string;

  @Column({ nullable: true, length: 50 })
  city?: string;

  @Column({ nullable: true, type: 'text' })
  homeAddress?: string;

  @Column({ default: 'default', length: 20 })
  invoiceContact: string;

  // ========== پلن ==========
  @ManyToOne(() => Plan, { eager: true })
  @JoinColumn({ name: 'planId' })
  plan: Plan;

  @Column()
  planId: number;

  @Column({
    type: 'enum',
    enum: BillingCycle,
    default: BillingCycle.MONTHLY,
  })
  billingCycle: BillingCycle;

  @Column({
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.PENDING,
  })
  paymentStatus: PaymentStatus;

  @Column({ type: 'timestamp', nullable: true })
  planStartDate?: Date;

  @Column({ type: 'timestamp', nullable: true })
  planEndDate?: Date;

  @Column({ type: 'decimal', default: 0 })
  planPrice: number;

  @Column({ nullable: true })
  transactionId?: string;

  // ========== وضعیت ==========
  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.ACTIVE,
  })
  status: UserStatus;

  // ========== توکن و امنیت ==========
  @Column({ nullable: true })
  @Exclude()
  refreshToken?: string;

  @Column({ nullable: true })
  @Exclude()
  otpCode?: string;

  @Column({ type: 'timestamp', nullable: true })
  otpExpiresAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastLoginAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => Customer, (customer) => customer.user)
  customers: Customer[];

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  walletBalance: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  smsBalance: number;

  // کیف پول جداگانه هوش مصنوعی (به تومان) - با شارژ از کیف پول اصلی پر می‌شود
  // و با هر پیام هوش مصنوعی (بر اساس نرخ لحظه‌ای دلار از نوبیتکس) کسر می‌شود.
  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  aiCreditBalance: number;

  @Column({ nullable: true })
  avatar?: string;

  // پلن پایه (demo-10-days) فقط یک‌بار قابل فعال‌سازی است
  @Column({ default: false })
  hasUsedDemoPlan: boolean;

  // تعداد دفعاتی که کاربر دامنه‌ی متصل‌شده را در طول همین دوره‌ی پلن عوض
  // کرده است؛ برای جلوگیری از سوءاستفاده (قطع اتصال و وصل سایت جدید مکرر
  // با یک اکانت) محدود می‌شود - در PluginService.registerSite بررسی می‌شود.
  @Column({ default: 0 })
  siteChangeCount: number;

  // آخرین دامنه‌ای که این کاربر ثبت/متصل کرده - حتی بعد از قطع اتصال هم
  // نگه داشته می‌شود تا بشود تشخیص داد که ثبت دامنه‌ی بعدی «تغییر» است یا
  // «همان دامنه‌ی قبلی».
  @Column({ nullable: true, length: 255 })
  lastConnectedDomain?: string;
}
