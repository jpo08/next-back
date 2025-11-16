import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type ReportableType = 'USER' | 'POST';

@Entity('report')
export class Report {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { name: 'user_reporter' })
  userReporter: string;

  @Column({ type: 'varchar', length: 255 })
  reason: string;

  @Column('uuid', { name: 'reportable_id' })
  reportableId: string;

  @Column({ name: 'reportable_type', type: 'varchar', length: 20 })
  reportableType: ReportableType;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

