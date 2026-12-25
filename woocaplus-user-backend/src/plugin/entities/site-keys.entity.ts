import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('site_keys')
export class SiteKeys {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  domain: string;

  @Column({ type: 'text', nullable: true })
  publicKey: string;

  @Column({ type: 'text', nullable: true })
  aesKey: string;

  @Column({ default: false })
  verified: boolean;

  @Column({ nullable: true })
  userId: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  pairingCodeHash: string | null;

  @Column({ type: 'timestamp', nullable: true })
  pairingCodeExpiresAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
