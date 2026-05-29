import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Course } from '../course/entities/course.entity';
import { Offering } from './entities/offering.entity';
import { OfferingController } from './offering.controller';
import { OfferingService } from './offering.service';
import { Parent } from '../parent/entities/parent.entity';
import { Session } from '../session/entities/session.entity';
import { Teacher } from '../teacher/entities/teacher.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Course, Offering, Parent, Session, Teacher])],
  controllers: [OfferingController],
  providers: [OfferingService],
  exports: [TypeOrmModule, OfferingService],
})
export class OfferingModule {}
