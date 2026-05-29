import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Offering } from '../offering/entities/offering.entity';
import { Session } from './entities/session.entity';
import { SessionController } from './session.controller';
import { SessionService } from './session.service';
import { Teacher } from '../teacher/entities/teacher.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Offering, Session, Teacher])],
  controllers: [SessionController],
  providers: [SessionService],
  exports: [TypeOrmModule, SessionService],
})
export class SessionModule {}
