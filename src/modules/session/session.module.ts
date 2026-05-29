import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Offering } from '../offering/entities/offering.entity';
import { Session } from './entities/session.entity';
import { Teacher } from '../teacher/entities/teacher.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Offering, Session, Teacher])],
  exports: [TypeOrmModule],
})
export class SessionModule {}
