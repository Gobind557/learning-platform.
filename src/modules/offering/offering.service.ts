import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DateTime } from 'luxon';
import { Repository } from 'typeorm';
import { Course } from '../course/entities/course.entity';
import { Parent } from '../parent/entities/parent.entity';
import { Session } from '../session/entities/session.entity';
import { Teacher } from '../teacher/entities/teacher.entity';
import { CreateOfferingDto } from './dto/create-offering.dto';
import { OfferingResponseDto } from './dto/offering-response.dto';
import { Offering } from './entities/offering.entity';

@Injectable()
export class OfferingService {
  constructor(
    @InjectRepository(Offering) private readonly offeringRepository: Repository<Offering>,
    @InjectRepository(Course) private readonly courseRepository: Repository<Course>,
    @InjectRepository(Teacher) private readonly teacherRepository: Repository<Teacher>,
    @InjectRepository(Parent) private readonly parentRepository: Repository<Parent>,
  ) {}

  async createForTeacher(teacherId: string, dto: CreateOfferingDto): Promise<Offering> {
    const [teacher, course] = await Promise.all([
      this.teacherRepository.findOneBy({ id: teacherId }),
      this.courseRepository.findOneBy({ id: dto.courseId }),
    ]);
    if (!teacher) {
      throw new NotFoundException('Teacher not found');
    }
    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return this.offeringRepository.save(
      this.offeringRepository.create({
        teacherId,
        courseId: dto.courseId,
        name: dto.name,
      }),
    );
  }

  async listForTeacher(teacherId: string): Promise<OfferingResponseDto[]> {
    const teacher = await this.teacherRepository.findOneBy({ id: teacherId });
    if (!teacher) {
      throw new NotFoundException('Teacher not found');
    }

    const offerings = await this.offeringRepository.find({
      where: { teacherId },
      relations: { sessions: true },
      order: { createdAt: 'DESC', sessions: { startTimeUtc: 'ASC' } },
    });
    return offerings.map((offering) => this.toResponse(offering));
  }

  async listForParent(parentId: string): Promise<OfferingResponseDto[]> {
    const parent = await this.parentRepository.findOneBy({ id: parentId });
    if (!parent) {
      throw new NotFoundException('Parent not found');
    }

    const offerings = await this.offeringRepository.find({
      relations: { sessions: true },
      order: { createdAt: 'DESC', sessions: { startTimeUtc: 'ASC' } },
    });
    return offerings.map((offering) => this.toResponse(offering, parent.timezone));
  }

  private toResponse(offering: Offering, timezone?: string): OfferingResponseDto {
    const sessions = (offering.sessions ?? []).map((session: Session) => ({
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
    }));

    return {
      id: offering.id,
      name: offering.name,
      courseId: offering.courseId,
      teacherId: offering.teacherId,
      createdAt: offering.createdAt.toISOString(),
      sessions,
    };
  }
}
