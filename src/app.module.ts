import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingModule } from './modules/booking/booking.module';
import { CourseModule } from './modules/course/course.module';
import { OfferingModule } from './modules/offering/offering.module';
import { ParentModule } from './modules/parent/parent.module';
import { SessionModule } from './modules/session/session.module';
import { TeacherModule } from './modules/teacher/teacher.module';
import { typeOrmConfig } from './database/typeorm.config';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: typeOrmConfig,
    }),
    CourseModule,
    TeacherModule,
    ParentModule,
    OfferingModule,
    SessionModule,
    BookingModule,
  ],
})
export class AppModule {}
