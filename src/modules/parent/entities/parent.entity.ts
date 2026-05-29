import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Booking } from '../../booking/entities/booking.entity';

@Entity({ name: 'parents' })
export class Parent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({ type: 'varchar', length: 100 })
  timezone: string;

  @OneToMany(() => Booking, (booking) => booking.parent)
  bookings: Booking[];
}
