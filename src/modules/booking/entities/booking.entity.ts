import {
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  Column,
} from 'typeorm';
import { Offering } from '../../offering/entities/offering.entity';
import { Parent } from '../../parent/entities/parent.entity';

@Entity({ name: 'bookings' })
@Unique('uq_bookings_parent_offering', ['parentId', 'offeringId'])
@Index('idx_bookings_parent_id', ['parentId'])
@Index('idx_bookings_offering_id', ['offeringId'])
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'parent_id', type: 'uuid' })
  parentId: string;

  @Column({ name: 'offering_id', type: 'uuid' })
  offeringId: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => Parent, (parent) => parent.bookings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'parent_id' })
  parent: Parent;

  @ManyToOne(() => Offering, (offering) => offering.bookings, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'offering_id' })
  offering: Offering;
}
