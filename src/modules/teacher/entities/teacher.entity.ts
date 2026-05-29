import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Offering } from '../../offering/entities/offering.entity';

@Entity({ name: 'teachers' })
export class Teacher {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({ type: 'varchar', length: 100 })
  timezone: string;

  @OneToMany(() => Offering, (offering) => offering.teacher)
  offerings: Offering[];
}
