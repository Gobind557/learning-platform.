import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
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

describe('Booking Integration Tests (e2e)', () => {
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
    // Clear all data before each test
    await bookingRepo.clear();
    await sessionRepo.clear();
    await offeringRepo.clear();
    await courseRepo.clear();
    await teacherRepo.clear();
    await parentRepo.clear();
  });

  describe('POST /bookings - Create Booking', () => {
    it('should successfully book an offering when sessions do not overlap', async () => {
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

      const offering = await offeringRepo.save({
        courseId: course.id,
        teacherId: teacher.id,
        name: 'Math 101 - Spring',
      });

      await sessionRepo.save([
        {
          offeringId: offering.id,
          startTimeUtc: new Date('2026-06-01T14:00:00Z'),
          endTimeUtc: new Date('2026-06-01T15:00:00Z'),
        },
      ]);

      const response = await request(app.getHttpServer())
        .post('/bookings')
        .send({
          parentId: parent.id,
          offeringId: offering.id,
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.parentId).toBe(parent.id);
      expect(response.body.offeringId).toBe(offering.id);
    });

    it('should return 404 when parent does not exist', async () => {
      const course = await courseRepo.save({
        title: 'Math 101',
        description: 'Basic Math',
      });
      const teacher = await teacherRepo.save({
        name: 'John Doe',
        timezone: 'America/New_York',
      });

      const offering = await offeringRepo.save({
        courseId: course.id,
        teacherId: teacher.id,
        name: 'Math 101 - Spring',
      });

      await sessionRepo.save([
        {
          offeringId: offering.id,
          startTimeUtc: new Date('2026-06-01T14:00:00Z'),
          endTimeUtc: new Date('2026-06-01T15:00:00Z'),
        },
      ]);

      const nonExistentParentId = '00000000-0000-0000-0000-000000000001';

      await request(app.getHttpServer())
        .post('/bookings')
        .send({
          parentId: nonExistentParentId,
          offeringId: offering.id,
        })
        .expect(404);
    });

    it('should return 404 when offering does not exist', async () => {
      const parent = await parentRepo.save({
        name: 'Jane Smith',
        timezone: 'America/New_York',
      });

      const nonExistentOfferingId = '00000000-0000-0000-0000-000000000002';

      await request(app.getHttpServer())
        .post('/bookings')
        .send({
          parentId: parent.id,
          offeringId: nonExistentOfferingId,
        })
        .expect(404);
    });

    it('should return 409 when trying to book an offering that overlaps with existing booking', async () => {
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

      // Create two offerings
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

      // Add overlapping sessions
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

      // Book first offering successfully
      await request(app.getHttpServer())
        .post('/bookings')
        .send({
          parentId: parent.id,
          offeringId: offering1.id,
        })
        .expect(201);

      // Try to book second offering (should conflict)
      await request(app.getHttpServer())
        .post('/bookings')
        .send({
          parentId: parent.id,
          offeringId: offering2.id,
        })
        .expect(409);
    });

    it('should return 409 when trying to book the same offering twice (unique constraint)', async () => {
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

      const offering = await offeringRepo.save({
        courseId: course.id,
        teacherId: teacher.id,
        name: 'Math 101 - Spring',
      });

      await sessionRepo.save([
        {
          offeringId: offering.id,
          startTimeUtc: new Date('2026-06-01T14:00:00Z'),
          endTimeUtc: new Date('2026-06-01T15:00:00Z'),
        },
      ]);

      // Book once
      await request(app.getHttpServer())
        .post('/bookings')
        .send({
          parentId: parent.id,
          offeringId: offering.id,
        })
        .expect(201);

      // Try to book again
      await request(app.getHttpServer())
        .post('/bookings')
        .send({
          parentId: parent.id,
          offeringId: offering.id,
        })
        .expect(409);
    });

    it('should return 422 when booking an offering without sessions', async () => {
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

      const offering = await offeringRepo.save({
        courseId: course.id,
        teacherId: teacher.id,
        name: 'Math 101 - Spring',
      });

      // Note: No sessions created for this offering

      await request(app.getHttpServer())
        .post('/bookings')
        .send({
          parentId: parent.id,
          offeringId: offering.id,
        })
        .expect(422);
    });

    it('should return 400 for invalid UUID format', async () => {
      await request(app.getHttpServer())
        .post('/bookings')
        .send({
          parentId: 'not-a-uuid',
          offeringId: 'also-not-a-uuid',
        })
        .expect(400);
    });
  });

  describe('GET /parents/:parentId/bookings - List Parent Bookings', () => {
    it('should return empty array when parent has no bookings', async () => {
      const parent = await parentRepo.save({
        name: 'Jane Smith',
        timezone: 'America/New_York',
      });

      const response = await request(app.getHttpServer())
        .get(`/parents/${parent.id}/bookings`)
        .expect(200);

      expect(response.body).toEqual([]);
    });

    it('should return bookings with sessions in parent-local timezone', async () => {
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
        timezone: 'Asia/Kolkata',
      });

      const offering = await offeringRepo.save({
        courseId: course.id,
        teacherId: teacher.id,
        name: 'Math 101 - Spring',
      });

      await sessionRepo.save([
        {
          offeringId: offering.id,
          startTimeUtc: new Date('2026-06-01T14:00:00Z'),
          endTimeUtc: new Date('2026-06-01T15:00:00Z'),
        },
      ]);

      await bookingRepo.save({
        parentId: parent.id,
        offeringId: offering.id,
      });

      const response = await request(app.getHttpServer())
        .get(`/parents/${parent.id}/bookings`)
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toHaveProperty('offering');
      expect(response.body[0].offering.sessions).toHaveLength(1);
      expect(response.body[0].offering.sessions[0]).toHaveProperty('startTimeLocal');
      expect(response.body[0].offering.sessions[0]).toHaveProperty('endTimeLocal');
    });

    it('should return 404 when parent does not exist', async () => {
      const nonExistentParentId = '00000000-0000-0000-0000-000000000001';

      await request(app.getHttpServer())
        .get(`/parents/${nonExistentParentId}/bookings`)
        .expect(404);
    });

    it('should return 400 for invalid parent UUID', async () => {
      await request(app.getHttpServer())
        .get('/parents/invalid-uuid/bookings')
        .expect(400);
    });
  });
});
