import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Course } from '../../course/entities/course.entity';
import { Session } from '../../session/entities/session.entity';
import { Teacher } from '../../teacher/entities/teacher.entity';
import { Booking } from '../../booking/entities/booking.entity';

@Entity({ name: 'offerings' })
@Index('idx_offerings_course_id', ['courseId'])
@Index('idx_offerings_teacher_id', ['teacherId'])
export class Offering {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'course_id', type: 'uuid' })
  courseId: string;

  @Column({ name: 'teacher_id', type: 'uuid' })
  teacherId: string;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => Course, (course) => course.offerings, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'course_id' })
  course: Course;

  @ManyToOne(() => Teacher, (teacher) => teacher.offerings, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'teacher_id' })
  teacher: Teacher;

  @OneToMany(() => Session, (session) => session.offering)
  sessions: Session[];

  @OneToMany(() => Booking, (booking) => booking.offering)
  bookings: Booking[];
}
