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

@Entity('api_tokens')
@Index(['userId'])
@Index(['isActive'])
@Index(['token'])
@Index(['domain'])
export class ApiToken {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, type: 'text' })
  token: string;

  @Column({ length: 100 })
  name: string;

  @Column({ default: true })
  @Index('idx_api_tokens_active')
  isActive: boolean;

  @Column({ nullable: true, length: 64 })
  secretKey: string;

  @Column({ type: 'simple-array', nullable: true })
  permissions: string[];

  @Column({ type: 'simple-array', nullable: true })
  allowedIps: string[];

  // ========== اطلاعات سایت وردپرس ==========
  @Column({ nullable: true, length: 500 })
  @Index('idx_api_tokens_siteUrl')
  siteUrl: string;

  @Column({ nullable: true, length: 500 })
  siteName: string;

  // ========== دامنه (برای verification) ==========
  @Column({ nullable: true, length: 255 })
  domain: string;

  // ========== وضعیت handshake ==========
  @Column({ default: false })
  isHandshaked: boolean;

  @Column({ type: 'timestamp', nullable: true })
  lastHandshakeAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  handshakeData: Record<string, any>;

  // ========== سایر فیلدها ==========
  @Column({ type: 'timestamp', nullable: true })
  lastUsedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  expiresAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  @Index('idx_api_tokens_userId')
  userId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
