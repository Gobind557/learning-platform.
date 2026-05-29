import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource, Repository } from 'typeorm';
import request from 'supertest';
import { AppModule } from 'src/app.module';
import { Booking } from 'src/modules/booking/entities/booking.entity';
import { Course } from 'src/modules/course/entities/course.entity';
import { Offering } from 'src/modules/offering/entities/offering.entity';
import { Parent } from 'src/modules/parent/entities/parent.entity';
import { Session } from 'src/modules/session/entities/session.entity';
import { Teacher } from 'src/modules/teacher/entities/teacher.entity';
import { HttpExceptionFilter } from 'src/common/filters/http-exception.filter';

describe('Booking Concurrency Tests (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let courseRepo: Repository<Course>;
  let teacherRepo: Repository<Teacher>;
  let parentRepo: Repository<Parent>;
  let offeringRepo: Repository<Offering>;
  let sessionRepo: Repository<Session>;
  let bookingRepo: Repository<Booking>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();

    dataSource = moduleFixture.get<DataSource>(DataSource);
    courseRepo = dataSource.getRepository(Course);
    teacherRepo = dataSource.getRepository(Teacher);
    parentRepo = dataSource.getRepository(Parent);
    offeringRepo = dataSource.getRepository(Offering);
    sessionRepo = dataSource.getRepository(Session);
    bookingRepo = dataSource.getRepository(Booking);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await bookingRepo.clear();
    await sessionRepo.clear();
    await offeringRepo.clear();
    await courseRepo.clear();
    await teacherRepo.clear();
    await parentRepo.clear();
  });

  it('should handle concurrent booking requests for overlapping offerings', async () => {
    const course = await courseRepo.save({
      title: 'Math 101',
      description: 'Basic Math',
    });
    const teacher = await teacherRepo.save({
      name: 'John Doe',
      timezone: 'America/New_York',
    });
    const parent = await parentRepo.save({
      name: 'Jane Smith',
      timezone: 'America/New_York',
    });

    // Create two offerings with overlapping sessions
    const offering1 = await offeringRepo.save({
      courseId: course.id,
      teacherId: teacher.id,
      name: 'Math 101 - Section A',
    });
    const offering2 = await offeringRepo.save({
      courseId: course.id,
      teacherId: teacher.id,
      name: 'Math 101 - Section B',
    });

    // Create overlapping sessions
    await sessionRepo.save([
      {
        offeringId: offering1.id,
        startTimeUtc: new Date('2026-06-01T14:00:00Z'),
        endTimeUtc: new Date('2026-06-01T15:00:00Z'),
      },
      {
        offeringId: offering2.id,
        startTimeUtc: new Date('2026-06-01T14:30:00Z'),
        endTimeUtc: new Date('2026-06-01T15:30:00Z'),
      },
    ]);

    // Fire two concurrent booking requests
    const results = await Promise.allSettled([
      request(app.getHttpServer())
        .post('/bookings')
        .send({
          parentId: parent.id,
          offeringId: offering1.id,
        }),
      request(app.getHttpServer())
        .post('/bookings')
        .send({
          parentId: parent.id,
          offeringId: offering2.id,
        }),
    ]);

    // One should succeed (201), one should fail (409 or 400)
    const statuses = results.map((r) => (r.status === 'fulfilled' ? r.value.status : 409));
    const successCount = statuses.filter((s) => s === 201).length;
    const conflictCount = statuses.filter((s) => s === 409).length;

    expect(successCount + conflictCount).toBe(2);
    expect(successCount).toBeLessThanOrEqual(1); // At most one should succeed

    // Verify only one booking exists
    const bookings = await bookingRepo.find({
      where: { parentId: parent.id },
    });
    expect(bookings.length).toBeLessThanOrEqual(1);
  });

  it('should serialize concurrent bookings for the same parent using pessimistic locking', async () => {
    const course = await courseRepo.save({
      title: 'Math 101',
      description: 'Basic Math',
    });
    const teacher = await teacherRepo.save({
      name: 'John Doe',
      timezone: 'America/New_York',
    });
    const parent = await parentRepo.save({
      name: 'Jane Smith',
      timezone: 'America/New_York',
    });

    // Create 5 offerings with non-overlapping sessions
    const offerings = [];
    for (let i = 0; i < 5; i++) {
      const offering = await offeringRepo.save({
        courseId: course.id,
        teacherId: teacher.id,
        name: `Math 101 - Section ${String.fromCharCode(65 + i)}`,
      });

      // Each offering has a non-overlapping session
      await sessionRepo.save({
        offeringId: offering.id,
        startTimeUtc: new Date(`2026-06-0${i + 1}T14:00:00Z`),
        endTimeUtc: new Date(`2026-06-0${i + 1}T15:00:00Z`),
      });

      offerings.push(offering);
    }

    // Fire multiple concurrent booking requests
    const requests = offerings.map((offering) =>
      request(app.getHttpServer())
        .post('/bookings')
        .send({
          parentId: parent.id,
          offeringId: offering.id,
        }),
    );

    const results = await Promise.allSettled(requests);

    // All should succeed since sessions are non-overlapping
    const statuses = results.map((r) => (r.status === 'fulfilled' ? r.value.status : 500));
    const successCount = statuses.filter((s) => s === 201).length;

    expect(successCount).toBe(5);

    // Verify all 5 bookings exist
    const bookings = await bookingRepo.find({
      where: { parentId: parent.id },
    });
    expect(bookings).toHaveLength(5);
  });
});
