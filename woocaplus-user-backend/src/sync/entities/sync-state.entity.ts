import {
  Column,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type {
  AppErrorCode,
  AppErrorPayload,
  SyncResourceStatus,
} from '../../common/errors/app-error-catalog';

export type SyncEntityType = 'customers' | 'orders' | 'products';

/** `idle` is a persistence-only state before the first run. */
export type SyncStateStatus = SyncResourceStatus | 'idle' | 'retrying';

@Entity('sync_states')
@Index('uq_sync_states_site_entity', ['apiTokenId', 'entityType'], {
  unique: true,
})
export class SyncState {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @Index()
  apiTokenId: string;

  @Column({ type: 'uuid' })
  @Index()
  userId: string;

  @Column({ type: 'varchar', length: 20 })
  entityType: SyncEntityType;

  @Column({ type: 'timestamp with time zone', nullable: true })
  checkpoint: Date | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  cursor: string | null;

  @Column({ type: 'timestamp with time zone', nullable: true })
  lastSuccessfulSyncAt: Date | null;

  @Column({ type: 'timestamp with time zone', nullable: true })
  lastFullReconciliationAt: Date | null;

  @Column({ type: 'varchar', length: 24, default: 'idle' })
  status: SyncStateStatus;

  @Column({ type: 'timestamp with time zone', nullable: true })
  lastAttemptAt: Date | null;

  @Column({ type: 'timestamp with time zone', nullable: true })
  lastFailedSyncAt: Date | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  lastErrorCode: AppErrorCode | null;

  /**
   * Sanitized catalog payload only. Never store Axios config, token, stack,
   * SQL, request body, response body or environment values here.
   */
  @Column({ type: 'jsonb', nullable: true })
  lastError: AppErrorPayload | null;

  @Column({ type: 'int', default: 0 })
  consecutiveFailures: number;

  @Column({ type: 'int', default: 0 })
  lastProcessedCount: number;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt: Date;
}
