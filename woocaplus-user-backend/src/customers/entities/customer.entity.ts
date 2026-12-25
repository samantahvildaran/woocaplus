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
import { User } from '../../users/entities/user.entity';
import { Order } from './order.entity';

@Entity('customers')
@Index('idx_customers_email', ['email'])
@Index('idx_customers_phone', ['phone'])
@Index('idx_customers_userId', ['userId'])
@Index('idx_customers_wpCustomerId', ['wpCustomerId'])
@Index('idx_customers_wpUserId', ['wpUserId'])
@Index('idx_customers_createdAt', ['createdAt'])
@Index('idx_customers_memberCode', ['memberCode'])
@Index('idx_customers_isMember', ['isMember'])
// Must be a non-partial unique index so TypeORM/Postgres ON CONFLICT upsert works.
@Index('uq_customers_user_wp_customer', ['userId', 'wpCustomerId'], {
  unique: true,
})
@Index('idx_customers_user_updated', ['userId', 'sourceUpdatedAt'])
@Index('idx_customers_user_seen', ['userId', 'lastSeenAt'])
export class Customer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'int', nullable: true })
  wpCustomerId: number | null;

  @Column({ type: 'int', nullable: true })
  wpUserId: number | null;

  @Column({ type: 'varchar', length: 100, default: '' })
  firstName: string;

  @Column({ type: 'varchar', length: 100, default: '' })
  lastName: string;

  @Column({ type: 'varchar', nullable: true, length: 150 })
  email: string | null;

  @Column({ type: 'varchar', nullable: true, length: 20 })
  phone: string | null;

  @Column({ type: 'date', nullable: true })
  dateOfBirth: Date | null;

  @Column({ type: 'varchar', nullable: true, length: 100 })
  province: string | null;

  @Column({ type: 'varchar', nullable: true, length: 100 })
  city: string | null;

  @Column({ type: 'text', nullable: true })
  address: string | null;

  @Column({ type: 'varchar', nullable: true, length: 10 })
  postalCode: string | null;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  totalSpent: number;

  @Column({ type: 'int', default: 0 })
  orderCount: number;

  @Column({ type: 'timestamp', nullable: true })
  lastOrderAt: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  firstOrderAt: Date | null;

  @Column({ type: 'int', default: 0 })
  loyaltyPoints: number;

  @Column({ type: 'varchar', nullable: true, length: 50 })
  loyaltyTier: string | null;

  @Column({ type: 'boolean', default: false })
  isMember: boolean;

  @Column({ type: 'varchar', nullable: true, length: 50 })
  memberCode: string | null;

  @Column({ type: 'varchar', nullable: true, length: 50 })
  loyaltyLevel: string | null;

  @Column({ type: 'int', default: 0 })
  totalPoints: number;

  @Column({ type: 'int', default: 0 })
  usablePoints: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  walletBalance: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  walletDeposit: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  walletWithdraw: number;

  // کیف پول باشگاه مشتریان - مجزا از کیف پول/اعتبار خود ووکامرس، فقط برای
  // کش‌بک پاداش سطح‌بندی. جمع می‌شود، هیچ برداشت مستقیمی از این ندارد؛
  // در وردپرس صرفاً به عنوان اعتبار قابل استفاده در خرید بعدی نمایش داده می‌شود.
  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  loyaltyCashbackBalance: number;

  @Column({ type: 'timestamp', nullable: true })
  joinedAt: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  loyaltyLastOrderAt: Date | null;

  @Column({ type: 'varchar', nullable: true, length: 20 })
  storageType: string | null;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any> | null;

  @ManyToOne(() => User, (user) => user.customers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'timestamp with time zone', nullable: true })
  sourceUpdatedAt: Date | null;

  @Column({ type: 'timestamp with time zone', nullable: true })
  lastSeenAt: Date | null;

  @Column({ type: 'timestamp with time zone', nullable: true })
  sourceDeletedAt: Date | null;

  @OneToMany(() => Order, (order) => order.customer)
  orders: Order[];

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;
}
