import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DateTime } from 'luxon';
import { Repository } from 'typeorm';
import { Offering } from '../offering/entities/offering.entity';
import { Teacher } from '../teacher/entities/teacher.entity';
import { CreateSessionDto } from './dto/create-session.dto';
import { Session } from './entities/session.entity';

@Injectable()
export class SessionService {
  constructor(
    @InjectRepository(Session) private readonly sessionRepository: Repository<Session>,
    @InjectRepository(Offering) private readonly offeringRepository: Repository<Offering>,
    @InjectRepository(Teacher) private readonly teacherRepository: Repository<Teacher>,
  ) {}

  async createForOffering(offeringId: string, dto: CreateSessionDto): Promise<Session> {
    const offering = await this.offeringRepository.findOneBy({ id: offeringId });
    if (!offering) {
      throw new NotFoundException('Offering not found');
    }

    const teacher = await this.teacherRepository.findOneBy({ id: offering.teacherId });
    if (!teacher) {
      throw new NotFoundException('Teacher not found');
    }

    const startTimeUtc = this.teacherLocalToUtc(dto.startLocalDateTime, teacher.timezone);
    const endTimeUtc = this.teacherLocalToUtc(dto.endLocalDateTime, teacher.timezone);
    if (startTimeUtc >= endTimeUtc) {
      throw new BadRequestException('Session end time must be after start time');
    }

    return this.sessionRepository.save(
      this.sessionRepository.create({
        offeringId,
        startTimeUtc,
        endTimeUtc,
      }),
    );
  }

  private teacherLocalToUtc(localDateTime: string, timezone: string): Date {
    const parsed = DateTime.fromISO(localDateTime, { zone: timezone });
    if (!parsed.isValid) {
      throw new BadRequestException(`Invalid local datetime for timezone ${timezone}`);
    }
    return parsed.toUTC().toJSDate();
  }
}
