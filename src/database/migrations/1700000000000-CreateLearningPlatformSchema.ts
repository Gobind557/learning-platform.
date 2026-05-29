import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateLearningPlatformSchema1700000000000 implements MigrationInterface {
  name = 'CreateLearningPlatformSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
    await queryRunner.query(`
      CREATE TABLE courses (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        title varchar(200) NOT NULL,
        description text NOT NULL
      )
    `);
    await queryRunner.query(`
      CREATE TABLE teachers (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        name varchar(160) NOT NULL,
        timezone varchar(100) NOT NULL
      )
    `);
    await queryRunner.query(`
      CREATE TABLE parents (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        name varchar(160) NOT NULL,
        timezone varchar(100) NOT NULL
      )
    `);
    await queryRunner.query(`
      CREATE TABLE offerings (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        course_id uuid NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
        teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE RESTRICT,
        name varchar(200) NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`
      CREATE TABLE sessions (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        offering_id uuid NOT NULL REFERENCES offerings(id) ON DELETE CASCADE,
        start_time_utc timestamptz NOT NULL,
        end_time_utc timestamptz NOT NULL,
        CONSTRAINT chk_sessions_start_before_end CHECK (start_time_utc < end_time_utc)
      )
    `);
    await queryRunner.query(`
      CREATE TABLE bookings (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        parent_id uuid NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
        offering_id uuid NOT NULL REFERENCES offerings(id) ON DELETE RESTRICT,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_bookings_parent_offering UNIQUE (parent_id, offering_id)
      )
    `);
    await queryRunner.query('CREATE INDEX idx_offerings_course_id ON offerings(course_id)');
    await queryRunner.query('CREATE INDEX idx_offerings_teacher_id ON offerings(teacher_id)');
    await queryRunner.query('CREATE INDEX idx_sessions_offering_id ON sessions(offering_id)');
    await queryRunner.query(
      'CREATE INDEX idx_sessions_time_range ON sessions(start_time_utc, end_time_utc)',
    );
    await queryRunner.query('CREATE INDEX idx_bookings_parent_id ON bookings(parent_id)');
    await queryRunner.query('CREATE INDEX idx_bookings_offering_id ON bookings(offering_id)');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX IF EXISTS idx_bookings_offering_id');
    await queryRunner.query('DROP INDEX IF EXISTS idx_bookings_parent_id');
    await queryRunner.query('DROP INDEX IF EXISTS idx_sessions_time_range');
    await queryRunner.query('DROP INDEX IF EXISTS idx_sessions_offering_id');
    await queryRunner.query('DROP INDEX IF EXISTS idx_offerings_teacher_id');
    await queryRunner.query('DROP INDEX IF EXISTS idx_offerings_course_id');
    await queryRunner.query('DROP TABLE IF EXISTS bookings');
    await queryRunner.query('DROP TABLE IF EXISTS sessions');
    await queryRunner.query('DROP TABLE IF EXISTS offerings');
    await queryRunner.query('DROP TABLE IF EXISTS parents');
    await queryRunner.query('DROP TABLE IF EXISTS teachers');
    await queryRunner.query('DROP TABLE IF EXISTS courses');
  }
}
