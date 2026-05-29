import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Course } from '../course/entities/course.entity';
import { Offering } from './entities/offering.entity';
import { Session } from '../session/entities/session.entity';
import { Teacher } from '../teacher/entities/teacher.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Course, Offering, Session, Teacher])],
  exports: [TypeOrmModule],
})
export class OfferingModule {}
