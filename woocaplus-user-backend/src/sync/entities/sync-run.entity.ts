import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type {
  AppErrorPayload,
  SyncResourceResult,
  SyncRunSummary,
  SyncRunStatus as CatalogSyncRunStatus,
} from '../../common/errors/app-error-catalog';

/**
 * `succeeded` is retained only for reading legacy rows.
 * New writes must use `success` or `partial_success`.
 */
export type SyncRunStatus = CatalogSyncRunStatus | 'skipped' | 'succeeded';

/**
 * The database column remains jsonb, so this richer shape does not require a
 * schema migration. Existing producers that only write numeric counters remain
 * compatible through the index signature.
 */
export interface SyncRunCounters {
  [key: string]: any;
  attempt?: number;
  maxAttempts?: number;
  total?: number;
  processed?: number;
  succeeded?: number;
  failed?: number;
  skipped?: number;
  warningCount?: number;
  errorCount?: number;
  resources?: SyncResourceResult[];
  summary?: SyncRunSummary;
  errors?: AppErrorPayload[];
}

@Entity('sync_runs')
@Index('idx_sync_runs_site_created', ['apiTokenId', 'createdAt'])
@Index('idx_sync_runs_status_created', ['status', 'createdAt'])
export class SyncRun {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  apiTokenId: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'varchar', length: 20, default: 'queued' })
  status: SyncRunStatus;

  @Column({ type: 'varchar', length: 100, nullable: true })
  jobId: string | null;

  @Column({ type: 'timestamp with time zone', nullable: true })
  startedAt: Date | null;

  @Column({ type: 'timestamp with time zone', nullable: true })
  completedAt: Date | null;

  @Column({ type: 'jsonb', default: {} })
  counters: SyncRunCounters;

  /**
   * Safe, user-facing fallback text only. Structured errors belong in
   * counters.errors/resources; never store stack traces, SQL, tokens or secrets.
   */
  @Column({ type: 'text', nullable: true })
  error: string | null;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt: Date;
}
