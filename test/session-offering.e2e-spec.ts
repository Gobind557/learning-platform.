import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource, Repository } from 'typeorm';
import request from 'supertest';
import { AppModule } from 'src/app.module';
import { Course } from 'src/modules/course/entities/course.entity';
import { Offering } from 'src/modules/offering/entities/offering.entity';
import { Session } from 'src/modules/session/entities/session.entity';
import { Teacher } from 'src/modules/teacher/entities/teacher.entity';
import { Parent } from 'src/modules/parent/entities/parent.entity';
import { HttpExceptionFilter } from 'src/common/filters/http-exception.filter';

describe('Session Integration Tests (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let courseRepo: Repository<Course>;
  let teacherRepo: Repository<Teacher>;
  let parentRepo: Repository<Parent>;
  let offeringRepo: Repository<Offering>;
  let sessionRepo: Repository<Session>;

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
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await sessionRepo.clear();
    await offeringRepo.clear();
    await courseRepo.clear();
    await teacherRepo.clear();
    await parentRepo.clear();
  });

  describe('POST /offerings/:offeringId/sessions - Create Session', () => {
    it('should successfully create a session with teacher-local datetime', async () => {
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

      const response = await request(app.getHttpServer())
        .post(`/offerings/${offering.id}/sessions`)
        .send({
          startLocalDateTime: '2026-06-01T09:00:00',
          endLocalDateTime: '2026-06-01T10:00:00',
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.offeringId).toBe(offering.id);
      expect(response.body.startTimeUtc).toBeDefined();
      expect(response.body.endTimeUtc).toBeDefined();
    });

    it('should convert teacher-local time to UTC correctly', async () => {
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

      await request(app.getHttpServer())
        .post(`/offerings/${offering.id}/sessions`)
        .send({
          startLocalDateTime: '2026-06-01T09:00:00',
          endLocalDateTime: '2026-06-01T10:00:00',
        })
        .expect(201);

      const sessions = await sessionRepo.find({
        where: { offeringId: offering.id },
      });

      expect(sessions).toHaveLength(1);
      // 9 AM EDT (UTC-4) = 1 PM UTC
      expect(sessions[0].startTimeUtc.getUTCHours()).toBe(13);
    });

    it('should return 400 when end time is not after start time', async () => {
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

      await request(app.getHttpServer())
        .post(`/offerings/${offering.id}/sessions`)
        .send({
          startLocalDateTime: '2026-06-01T10:00:00',
          endLocalDateTime: '2026-06-01T09:00:00',
        })
        .expect(400);
    });

    it('should return 400 for invalid local datetime format', async () => {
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

      await request(app.getHttpServer())
        .post(`/offerings/${offering.id}/sessions`)
        .send({
          startLocalDateTime: '2026-06-01T09:00:00Z', // Should not have Z
          endLocalDateTime: '2026-06-01T10:00:00',
        })
        .expect(400);
    });

    it('should return 404 when offering does not exist', async () => {
      const nonExistentOfferingId = '00000000-0000-0000-0000-000000000001';

      await request(app.getHttpServer())
        .post(`/offerings/${nonExistentOfferingId}/sessions`)
        .send({
          startLocalDateTime: '2026-06-01T09:00:00',
          endLocalDateTime: '2026-06-01T10:00:00',
        })
        .expect(404);
    });

    it('should return 400 for invalid offering UUID', async () => {
      await request(app.getHttpServer())
        .post('/offerings/invalid-uuid/sessions')
        .send({
          startLocalDateTime: '2026-06-01T09:00:00',
          endLocalDateTime: '2026-06-01T10:00:00',
        })
        .expect(400);
    });
  });
});

describe('Offering Integration Tests (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let courseRepo: Repository<Course>;
  let teacherRepo: Repository<Teacher>;
  let parentRepo: Repository<Parent>;
  let offeringRepo: Repository<Offering>;
  let sessionRepo: Repository<Session>;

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
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await sessionRepo.clear();
    await offeringRepo.clear();
    await courseRepo.clear();
    await teacherRepo.clear();
    await parentRepo.clear();
  });

  describe('POST /teachers/:teacherId/offerings - Create Offering', () => {
    it('should successfully create an offering for a teacher', async () => {
      const course = await courseRepo.save({
        title: 'Math 101',
        description: 'Basic Math',
      });
      const teacher = await teacherRepo.save({
        name: 'John Doe',
        timezone: 'America/New_York',
      });

      const response = await request(app.getHttpServer())
        .post(`/teachers/${teacher.id}/offerings`)
        .send({
          courseId: course.id,
          name: 'Math 101 - Spring 2026',
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.teacherId).toBe(teacher.id);
      expect(response.body.courseId).toBe(course.id);
      expect(response.body.name).toBe('Math 101 - Spring 2026');
    });

    it('should return 404 when teacher does not exist', async () => {
      const course = await courseRepo.save({
        title: 'Math 101',
        description: 'Basic Math',
      });
      const nonExistentTeacherId = '00000000-0000-0000-0000-000000000001';

      await request(app.getHttpServer())
        .post(`/teachers/${nonExistentTeacherId}/offerings`)
        .send({
          courseId: course.id,
          name: 'Math 101 - Spring 2026',
        })
        .expect(404);
    });

    it('should return 404 when course does not exist', async () => {
      const teacher = await teacherRepo.save({
        name: 'John Doe',
        timezone: 'America/New_York',
      });
      const nonExistentCourseId = '00000000-0000-0000-0000-000000000002';

      await request(app.getHttpServer())
        .post(`/teachers/${teacher.id}/offerings`)
        .send({
          courseId: nonExistentCourseId,
          name: 'Math 101 - Spring 2026',
        })
        .expect(404);
    });

    it('should return 400 for missing required fields', async () => {
      const teacher = await teacherRepo.save({
        name: 'John Doe',
        timezone: 'America/New_York',
      });

      await request(app.getHttpServer())
        .post(`/teachers/${teacher.id}/offerings`)
        .send({
          name: 'Math 101 - Spring 2026',
          // Missing courseId
        })
        .expect(400);
    });
  });

  describe('GET /teachers/:teacherId/offerings - List Offerings for Teacher', () => {
    it('should return empty array when teacher has no offerings', async () => {
      const teacher = await teacherRepo.save({
        name: 'John Doe',
        timezone: 'America/New_York',
      });

      const response = await request(app.getHttpServer())
        .get(`/teachers/${teacher.id}/offerings`)
        .expect(200);

      expect(response.body).toEqual([]);
    });

    it('should return offerings with sessions for a teacher', async () => {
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

      const response = await request(app.getHttpServer())
        .get(`/teachers/${teacher.id}/offerings`)
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0].sessions).toHaveLength(1);
    });

    it('should return 404 when teacher does not exist', async () => {
      const nonExistentTeacherId = '00000000-0000-0000-0000-000000000001';

      await request(app.getHttpServer())
        .get(`/teachers/${nonExistentTeacherId}/offerings`)
        .expect(404);
    });
  });

  describe('GET /offerings - List Offerings for Parent', () => {
    it('should return offerings with sessions in parent timezone', async () => {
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

      const response = await request(app.getHttpServer())
        .get(`/offerings?parentId=${parent.id}`)
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0].sessions[0]).toHaveProperty('startTimeLocal');
      expect(response.body[0].sessions[0]).toHaveProperty('endTimeLocal');
    });

    it('should return 404 when parent does not exist', async () => {
      const nonExistentParentId = '00000000-0000-0000-0000-000000000001';

      await request(app.getHttpServer())
        .get(`/offerings?parentId=${nonExistentParentId}`)
        .expect(404);
    });

    it('should return 400 when parentId query parameter is missing', async () => {
      await request(app.getHttpServer())
        .get('/offerings')
        .expect(400);
    });

    it('should return 400 for invalid parent UUID', async () => {
      await request(app.getHttpServer())
        .get('/offerings?parentId=invalid-uuid')
        .expect(400);
    });
  });
});
