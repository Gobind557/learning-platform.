import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DateTime } from 'luxon';
import { DataSource, In, QueryFailedError, Repository } from 'typeorm';
import { BookingConflictException } from '../../common/exceptions/booking-conflict.exception';
import { OfferingResponseDto } from '../offering/dto/offering-response.dto';
import { Offering } from '../offering/entities/offering.entity';
import { Parent } from '../parent/entities/parent.entity';
import { Session } from '../session/entities/session.entity';
import { BookingConflictDetector } from './booking-conflict.detector';
import { CreateBookingDto } from './dto/create-booking.dto';
import { BookingResponseDto } from './dto/booking-response.dto';
import { Booking } from './entities/booking.entity';

@Injectable()
export class BookingService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(Booking) private readonly bookingRepository: Repository<Booking>,
    @InjectRepository(Parent) private readonly parentRepository: Repository<Parent>,
  ) {}

  async create(dto: CreateBookingDto): Promise<BookingResponseDto> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const parent = await queryRunner.manager.findOne(Parent, {
        where: { id: dto.parentId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!parent) {
        throw new NotFoundException('Parent not found');
      }

      const offering = await queryRunner.manager.findOne(Offering, {
        where: { id: dto.offeringId },
      });
      if (!offering) {
        throw new NotFoundException('Offering not found');
      }

      const targetSessions = await queryRunner.manager.find(Session, {
        where: { offeringId: dto.offeringId },
        order: { startTimeUtc: 'ASC' },
      });
      if (targetSessions.length === 0) {
        throw new UnprocessableEntityException('Cannot book an offering without sessions');
      }

      const existingBookings = await queryRunner.manager.find(Booking, {
        where: { parentId: dto.parentId },
      });
      const existingOfferingIds = existingBookings.map((booking) => booking.offeringId);
      const existingSessions =
        existingOfferingIds.length === 0
          ? []
          : await queryRunner.manager.find(Session, {
              where: { offeringId: In(existingOfferingIds) },
            });

      if (BookingConflictDetector.hasOverlap(existingSessions, targetSessions)) {
        throw new BookingConflictException();
      }

      const booking = queryRunner.manager.create(Booking, {
        parentId: dto.parentId,
        offeringId: dto.offeringId,
      });
      const saved = await queryRunner.manager.save(Booking, booking);
      await queryRunner.commitTransaction();
      return this.toResponse(saved);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Parent has already booked this offering');
      }
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async listForParent(parentId: string): Promise<BookingResponseDto[]> {
    const parent = await this.parentRepository.findOneBy({ id: parentId });
    if (!parent) {
      throw new NotFoundException('Parent not found');
    }

    const bookings = await this.bookingRepository.find({
      where: { parentId },
      relations: { offering: { sessions: true } },
      order: { createdAt: 'DESC' },
    });
    return bookings.map((booking) => this.toResponse(booking, parent.timezone));
  }

  private toResponse(booking: Booking, timezone?: string): BookingResponseDto {
    return {
      id: booking.id,
      parentId: booking.parentId,
      offeringId: booking.offeringId,
      createdAt: booking.createdAt.toISOString(),
      offering: booking.offering ? this.offeringToResponse(booking.offering, timezone) : undefined,
    };
  }

  private offeringToResponse(offering: Offering, timezone?: string): OfferingResponseDto {
    return {
      id: offering.id,
      name: offering.name,
      courseId: offering.courseId,
      teacherId: offering.teacherId,
      createdAt: offering.createdAt.toISOString(),
      sessions: (offering.sessions ?? []).map((session) => ({
        id: session.id,
        startTimeUtc: session.startTimeUtc.toISOString(),
        endTimeUtc: session.endTimeUtc.toISOString(),
        startTimeLocal: timezone
          ? DateTime.fromJSDate(session.startTimeUtc, { zone: 'utc' }).setZone(timezone).toISO() ??
            undefined
          : undefined,
        endTimeLocal: timezone
          ? DateTime.fromJSDate(session.endTimeUtc, { zone: 'utc' }).setZone(timezone).toISO() ??
            undefined
          : undefined,
      })),
    };
  }

  private isUniqueViolation(error: unknown): boolean {
    return error instanceof QueryFailedError && (error.driverError as { code?: string }).code === '23505';
  }
}
