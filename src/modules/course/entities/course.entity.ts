import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Offering } from '../../offering/entities/offering.entity';

@Entity({ name: 'courses' })
export class Course {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @OneToMany(() => Offering, (offering) => offering.course)
  offerings: Offering[];
}
