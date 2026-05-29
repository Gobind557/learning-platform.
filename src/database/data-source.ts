import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Booking } from '../modules/booking/entities/booking.entity';
import { Course } from '../modules/course/entities/course.entity';
import { Offering } from '../modules/offering/entities/offering.entity';
import { Parent } from '../modules/parent/entities/parent.entity';
import { Session } from '../modules/session/entities/session.entity';
import { Teacher } from '../modules/teacher/entities/teacher.entity';

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USERNAME ?? 'postgres',
  password: process.env.DB_PASSWORD ?? 'postgres',
  database: process.env.DB_NAME ?? 'learning_platform',
  entities: [Booking, Course, Offering, Parent, Session, Teacher],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
});
