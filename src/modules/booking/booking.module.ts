import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Booking } from './entities/booking.entity';
import { Offering } from '../offering/entities/offering.entity';
import { Parent } from '../parent/entities/parent.entity';
import { Session } from '../session/entities/session.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Booking, Offering, Parent, Session])],
  exports: [TypeOrmModule],
})
export class BookingModule {}
