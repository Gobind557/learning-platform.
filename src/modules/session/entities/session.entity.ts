import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Offering } from '../../offering/entities/offering.entity';

@Entity({ name: 'sessions' })
@Index('idx_sessions_offering_id', ['offeringId'])
@Index('idx_sessions_time_range', ['startTimeUtc', 'endTimeUtc'])
export class Session {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'offering_id', type: 'uuid' })
  offeringId: string;

  @Column({ name: 'start_time_utc', type: 'timestamptz' })
  startTimeUtc: Date;

  @Column({ name: 'end_time_utc', type: 'timestamptz' })
  endTimeUtc: Date;

  @ManyToOne(() => Offering, (offering) => offering.sessions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'offering_id' })
  offering: Offering;
}
