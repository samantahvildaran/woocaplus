import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('abandoned_carts')
@Index('idx_abandoned_user_abandoned', ['userId', 'abandonedAt'])
@Index('idx_abandoned_updated', ['updatedAt'])
export class AbandonedCart {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  wpCartKey: string | null;

  @Column({ type: 'int', nullable: true })
  wpOrderId: number | null;

  @Column({ type: 'uuid', nullable: true })
  customerId: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  customerEmail: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  customerPhone: string | null;

  @Column({ type: 'boolean', default: false })
  isMember: boolean;

  @Column({ type: 'jsonb', default: [] })
  items: Record<string, any>[];

  @Column({ type: 'int', default: 0 })
  itemCount: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  cartTotal: number;

  @Column({ type: 'varchar', length: 30, default: 'plugin' })
  source: string;

  @Column({ type: 'timestamp' })
  abandonedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  recoveredAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
