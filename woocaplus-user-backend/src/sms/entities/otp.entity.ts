import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('otp_codes')
@Index(['mobile'])
@Index(['mobile', 'purpose', 'used'])
@Index(['mobile', 'purpose'], { unique: true })
export class OtpCode {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 11 })
  mobile: string;

  /** HMAC of the code; plaintext OTPs must never be persisted. */
  @Column({ type: 'varchar', length: 64, nullable: true })
  codeHash: string | null;

  @Column({ length: 20 })
  purpose: string;

  @Column()
  expiresAt: Date;

  @Column({ default: false })
  used: boolean;

  @Column({ default: 0 })
  attemptCount: number;

  @Column({ type: 'timestamp with time zone', nullable: true })
  lastSentAt: Date | null;

  @Column({ default: 0 })
  sendCount: number;

  @Column({ type: 'timestamp with time zone', nullable: true })
  sendWindowStartedAt: Date | null;

  @Column({ type: 'timestamp with time zone', nullable: true })
  sendLockedUntil: Date | null;

  @Column({ type: 'timestamp with time zone', nullable: true })
  verifyLockedUntil: Date | null;

  @CreateDateColumn()
  createdAt: Date;
}
