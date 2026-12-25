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
import { User } from '../../users/entities/user.entity';

@Entity('products')
@Index('uq_products_user_wp_product', ['userId', 'wpProductId'], {
  unique: true,
})
@Index('idx_products_user_updated', ['userId', 'sourceUpdatedAt'])
@Index('idx_products_user_seen', ['userId', 'lastSeenAt'])
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  wpProductId: number;

  @Column({ length: 200 })
  name: string;

  @Column({ nullable: true, length: 100 })
  sku: string;

  @Column({ nullable: true, type: 'text' })
  description: string;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  price: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  regularPrice: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  salePrice: number;

  @Column({ default: 0 })
  stockQuantity: number;

  @Column({ nullable: true, length: 50 })
  stockStatus: string;

  @Column({ type: 'simple-array', nullable: true })
  categories: string[];

  @Column({ type: 'simple-array', nullable: true })
  tags: string[];

  @Column({ type: 'simple-array', nullable: true })
  images: string[];

  @Column({ nullable: true, length: 500 })
  mainImage: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: 0 })
  totalSales: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  totalRevenue: number;

  @Column({ type: 'int', default: 0 })
  purchasePoints: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: string;

  @Column({ type: 'timestamp with time zone', nullable: true })
  sourceUpdatedAt: Date | null;

  @Column({ type: 'timestamp with time zone', nullable: true })
  lastSeenAt: Date | null;

  @Column({ type: 'timestamp with time zone', nullable: true })
  sourceDeletedAt: Date | null;

  @CreateDateColumn()
  @Index('idx_products_createdAt')
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
