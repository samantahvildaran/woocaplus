import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Customer } from './customer.entity';
import { User } from '../../users/entities/user.entity';

export enum OrderStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  ON_HOLD = 'on-hold',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
  FAILED = 'failed',
  DRAFT = 'draft',
  CHECKOUT_DRAFT = 'checkout-draft',
  TRASH = 'trash',
}

@Entity('orders')
@Index('idx_orders_wpOrderId', ['wpOrderId'])
@Index('idx_orders_customerId', ['customerId'])
@Index('idx_orders_userId', ['userId'])
@Index('idx_orders_status', ['status'])
@Index('idx_orders_createdAt', ['createdAt'])
@Index('idx_orders_dateCreated', ['dateCreated'])
@Index('idx_orders_loyaltyMemberCode', ['loyaltyMemberCode'])
@Index('uq_orders_user_wp_order', ['userId', 'wpOrderId'], {
  unique: true,
})
@Index('idx_orders_user_updated', ['userId', 'sourceUpdatedAt'])
@Index('idx_orders_user_seen', ['userId', 'lastSeenAt'])
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'int' })
  wpOrderId: number;

  @Column({ type: 'varchar', nullable: true, length: 50 })
  orderNumber: string | null;

  @Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.PENDING,
  })
  status: OrderStatus;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  total: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  discount: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  shipping: number;

  @Column({ type: 'varchar', length: 10, default: 'IRT' })
  currency: string;

  @Column({ type: 'varchar', nullable: true, length: 50 })
  paymentMethod: string | null;

  @Column({ type: 'jsonb', nullable: true })
  items: Record<string, any>[] | null;

  @Column({ type: 'jsonb', nullable: true })
  billingAddress: Record<string, any> | null;

  @Column({ type: 'jsonb', nullable: true })
  shippingAddress: Record<string, any> | null;

  @Column({ type: 'timestamp' })
  dateCreated: Date;

  @Column({ type: 'timestamp', nullable: true })
  dateCompleted: Date | null;

  @ManyToOne(() => Customer, (customer) => customer.orders, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'customerId' })
  customer: Customer | null;

  @Column({ type: 'uuid', nullable: true })
  customerId: string | null;

  @Column({ type: 'int', nullable: true })
  wpCustomerId: number | null;

  @Column({ type: 'int', default: 0 })
  loyaltyPointsUsed: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  loyaltyDiscountAmount: number;

  @Column({ type: 'int', default: 0 })
  loyaltyPointsEarned: number;

  @Column({ type: 'varchar', nullable: true, length: 50 })
  loyaltyMemberCode: string | null;

  @Column({ type: 'varchar', nullable: true, length: 20 })
  loyaltyCustomerMobile: string | null;

  @Column({ type: 'boolean', default: false })
  loyaltyProcessed: boolean;

  @ManyToOne(() => User, {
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

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;
}
