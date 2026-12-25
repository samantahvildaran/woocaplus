import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

/** Immutable reward event received from the WordPress plugin. */
@Entity('campaign_grants')
@Index('uq_campaign_grants_user_key', ['userId', 'grantKey'], { unique: true })
@Index('idx_campaign_grants_user_campaign', ['userId', 'campaignId'])
export class CampaignGrant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'uuid' })
  campaignId: string;

  @Column({ type: 'varchar', length: 191 })
  grantKey: string;

  @Column({ type: 'varchar', length: 50, default: '' })
  campaignKind: string;

  @Column({ type: 'varchar', length: 50, default: '' })
  rewardType: string;

  @Column({ type: 'varchar', length: 100, default: '' })
  rewardValue: string;

  @Column({ type: 'integer', default: 0 })
  points: number;

  @Column({ type: 'numeric', precision: 18, scale: 2, default: 0 })
  amount: number;

  @Column({ type: 'varchar', length: 64, nullable: true })
  couponCode: string | null;

  // Local WordPress customer IDs are intentionally stored as external IDs.
  @Column({ type: 'varchar', length: 64, nullable: true })
  customerExternalId: string | null;

  @Column({ type: 'timestamptz' })
  grantedAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}
