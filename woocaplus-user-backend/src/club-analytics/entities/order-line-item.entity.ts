import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('order_line_items')
@Index('idx_oli_user_ordered', ['userId', 'orderedAt'])
@Index('idx_oli_user_status_ordered', ['userId', 'orderStatus', 'orderedAt'])
@Index('idx_oli_user_product', ['userId', 'wpProductId'])
@Index('idx_oli_order', ['orderId'])
@Index('idx_oli_user_member_ordered', ['userId', 'isMemberOrder', 'orderedAt'])
export class OrderLineItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'uuid' })
  orderId: string;

  @Column({ type: 'int' })
  wpOrderId: number;

  @Column({ type: 'uuid', nullable: true })
  customerId: string | null;

  @Column({ type: 'int', nullable: true })
  wpProductId: number | null;

  @Column({ type: 'varchar', length: 500, default: '' })
  productName: string;

  @Column({ type: 'int', default: 1 })
  quantity: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  lineTotal: number;

  @Column({ type: 'text', array: true, nullable: true })
  categories: string[] | null;

  @Column({ type: 'timestamp' })
  orderedAt: Date;

  @Column({ type: 'varchar', length: 50 })
  orderStatus: string;

  @Column({ type: 'boolean', default: false })
  isMemberOrder: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
