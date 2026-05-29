# Learning Platform Backend

A production-grade NestJS + PostgreSQL + TypeORM backend for a global live-learning platform with transaction-safe booking, timezone support, and comprehensive testing.

## Architecture

### Technology Stack
- **Runtime**: Node.js 22
- **Framework**: NestJS 10 with TypeScript
- **Database**: PostgreSQL 16 with TypeORM
- **Validation**: class-validator with custom decorators
- **Timezone Handling**: Luxon
- **Testing**: Jest + Supertest
- **API Documentation**: Swagger/OpenAPI
- **Containerization**: Docker + Docker Compose

### Project Structure

```
src/
├── main.ts                 # Application entry point with Swagger setup
├── app.module.ts          # Root module
├── common/
│   ├── exceptions/        # Custom exception classes
│   ├── filters/           # Global exception filter
│   ├── pipes/             # UUID validation pipe
│   ├── validators/        # Custom validation decorators
│   └── interceptors/      # Global interceptors (if needed)
├── database/
│   ├── data-source.ts     # TypeORM data source configuration
│   ├── typeorm.config.ts  # Database configuration factory
│   └── migrations/        # Schema migrations
└── modules/
    ├── booking/           # Booking module (transaction-safe)
    ├── course/            # Course module
    ├── offering/          # Offering module
    ├── session/           # Session module (timezone conversion)
    ├── teacher/           # Teacher module
    └── parent/            # Parent module

test/
├── jest-e2e.json          # E2E test configuration
├── booking.e2e-spec.ts    # Booking endpoint tests
├── session-offering.e2e-spec.ts  # Session & offering tests
└── booking-concurrency.e2e-spec.ts  # Concurrency tests

dist/                       # Compiled output
```

## Schema Design

### Tables

#### `courses`
- `id` (UUID, PRIMARY KEY)
- `title` (VARCHAR(200), NOT NULL)
- `description` (TEXT, NOT NULL)

#### `teachers`
- `id` (UUID, PRIMARY KEY)
- `name` (VARCHAR(160), NOT NULL)
- `timezone` (VARCHAR(100), NOT NULL, IANA timezone)

#### `parents`
- `id` (UUID, PRIMARY KEY)
- `name` (VARCHAR(160), NOT NULL)
- `timezone` (VARCHAR(100), NOT NULL, IANA timezone)

#### `offerings`
- `id` (UUID, PRIMARY KEY)
- `course_id` (UUID, FOREIGN KEY → courses, ON DELETE RESTRICT)
- `teacher_id` (UUID, FOREIGN KEY → teachers, ON DELETE RESTRICT)
- `name` (VARCHAR(200), NOT NULL)
- `created_at` (TIMESTAMPTZ, NOT NULL, DEFAULT now())
- **Indexes**: `course_id`, `teacher_id`

#### `sessions`
- `id` (UUID, PRIMARY KEY)
- `offering_id` (UUID, FOREIGN KEY → offerings, ON DELETE CASCADE)
- `start_time_utc` (TIMESTAMPTZ, NOT NULL)
- `end_time_utc` (TIMESTAMPTZ, NOT NULL)
- **Constraint**: `start_time_utc < end_time_utc`
- **Indexes**: `offering_id`, `(start_time_utc, end_time_utc)`

#### `bookings`
- `id` (UUID, PRIMARY KEY)
- `parent_id` (UUID, FOREIGN KEY → parents, ON DELETE CASCADE)
- `offering_id` (UUID, FOREIGN KEY → offerings, ON DELETE RESTRICT)
- `created_at` (TIMESTAMPTZ, NOT NULL, DEFAULT now())
- **Unique Constraint**: `(parent_id, offering_id)`
- **Indexes**: `parent_id`, `offering_id`

### Key Design Decisions

1. **UUID Primary Keys**: Used for production safety and distributed systems compatibility.
2. **TIMESTAMPTZ for Timestamps**: All timestamps stored in UTC (timestamptz).
3. **Unique Constraint on Bookings**: Prevents duplicate bookings of the same offering for the same parent.
4. **Pessimistic Locking**: Parent row is locked during booking transaction to prevent race conditions.
5. **ON DELETE RESTRICT for Offerings**: Prevents deletion of offerings that have bookings, maintaining referential integrity.

## Timezone Strategy

### Design
- Teachers create sessions using their local timezone (stored on Teacher profile).
- Sessions are converted to UTC and stored as `timestamptz`.
- Parents view sessions in their local timezone (stored on Parent profile).
- Conversion is bidirectional using Luxon library.

### Implementation Details

#### Session Creation (Teacher Local → UTC)
1. Teacher submits `startLocalDateTime` and `endLocalDateTime` (ISO format, no offset).
2. Offering service retrieves the teacher's timezone from the Teacher record.
3. Luxon parses the local datetime in the teacher's timezone.
4. Datetime is converted to UTC using `DateTime.toUTC().toJSDate()`.
5. UTC dates are stored in `start_time_utc` and `end_time_utc`.

#### Session Response (UTC → Parent Local)
1. Session data is retrieved with `startTimeUtc` and `endTimeUtc`.
2. When returning to a parent, Luxon converts UTC to parent's timezone.
3. Parent receives both UTC (`startTimeUtc`, `endTimeUtc`) and local times (`startTimeLocal`, `endTimeLocal`).

#### Validation
- `@IsLocalDateTime()`: Validates ISO format without timezone offset.
- `@IsAfterProperty()`: Ensures end time is after start time.
- `@IsTimezone()`: Validates IANA timezone against Luxon's zone database.

## Booking and Concurrency

### Transaction-Safe Booking Flow

```
POST /bookings

1. Start transaction
2. Lock parent row (pessimistic write lock)
   - SELECT ... FOR UPDATE on parent
   - Ensures no other transaction can modify this parent simultaneously
3. Verify target offering exists and has sessions
4. Fetch all existing bookings for this parent
5. Fetch all sessions for already-booked offerings
6. Fetch all sessions for target offering
7. Detect conflicts:
   - Check if any existing session overlaps with any target session
   - Overlap = existing.start < target.end AND existing.end > target.start
8. If conflict detected, rollback and throw 409 Conflict
9. If no conflict, insert booking
10. Commit transaction
11. Return booking response
```

### Concurrency Guarantees

1. **Pessimistic Locking**: Parent row is locked during entire transaction.
   - Serializes all booking attempts for the same parent.
   - Prevents race conditions where overlapping bookings could slip through.

2. **Unique Constraint**: Database-level uniqueness on `(parent_id, offering_id)`.
   - Prevents duplicate bookings even if conflict detection fails.
   - Throws 409 Conflict if duplicate booking is attempted.

3. **Conflict Detection**: Pure, unit-testable helper method.
   - Independent of TypeORM, easy to test in isolation.
   - Correctly handles:
     - Sessions that touch at boundaries (no conflict).
     - Sessions that partially overlap.
     - One session fully containing another.

### Testing

- **Unit Tests**: BookingConflictDetector edge cases (10+ scenarios).
- **Integration Tests**: Offering/session CRUD, booking success/failure, validation.
- **Concurrency Tests**: Parallel booking requests for same parent, serialization verification.

## API Endpoints

### Offerings

#### Create Offering
```http
POST /teachers/:teacherId/offerings
Content-Type: application/json

{
  "courseId": "uuid",
  "name": "Course Name - Section"
}

Response: 201 Created
{
  "id": "uuid",
  "teacherId": "uuid",
  "courseId": "uuid",
  "name": "string",
  "createdAt": "ISO8601"
}
```

#### List Offerings for Teacher
```http
GET /teachers/:teacherId/offerings

Response: 200 OK
[
  {
    "id": "uuid",
    "teacherId": "uuid",
    "courseId": "uuid",
    "name": "string",
    "createdAt": "ISO8601",
    "sessions": [
      {
        "id": "uuid",
        "startTimeUtc": "ISO8601",
        "endTimeUtc": "ISO8601"
      }
    ]
  }
]
```

#### List All Offerings (for Parent)
```http
GET /offerings?parentId=uuid

Response: 200 OK
[
  {
    "id": "uuid",
    "teacherId": "uuid",
    "courseId": "uuid",
    "name": "string",
    "createdAt": "ISO8601",
    "sessions": [
      {
        "id": "uuid",
        "startTimeUtc": "ISO8601",
        "endTimeUtc": "ISO8601",
        "startTimeLocal": "ISO8601 with offset",
        "endTimeLocal": "ISO8601 with offset"
      }
    ]
  }
]
```

### Sessions

#### Create Session
```http
POST /offerings/:offeringId/sessions
Content-Type: application/json

{
  "startLocalDateTime": "2026-06-01T09:00:00",
  "endLocalDateTime": "2026-06-01T10:00:00"
}

Response: 201 Created
{
  "id": "uuid",
  "offeringId": "uuid",
  "startTimeUtc": "2026-06-01T13:00:00Z",
  "endTimeUtc": "2026-06-01T14:00:00Z"
}
```

### Bookings

#### Create Booking
```http
POST /bookings
Content-Type: application/json

{
  "parentId": "uuid",
  "offeringId": "uuid"
}

Response: 201 Created
{
  "id": "uuid",
  "parentId": "uuid",
  "offeringId": "uuid",
  "createdAt": "ISO8601",
  "offering": { ... }
}

Response: 409 Conflict (overlapping sessions)
Response: 404 Not Found (parent or offering not found)
Response: 422 Unprocessable Entity (offering has no sessions)
```

#### List Parent Bookings
```http
GET /parents/:parentId/bookings

Response: 200 OK
[
  {
    "id": "uuid",
    "parentId": "uuid",
    "offeringId": "uuid",
    "createdAt": "ISO8601",
    "offering": {
      "id": "uuid",
      "courseId": "uuid",
      "teacherId": "uuid",
      "name": "string",
      "createdAt": "ISO8601",
      "sessions": [
        {
          "id": "uuid",
          "startTimeUtc": "ISO8601",
          "endTimeUtc": "ISO8601",
          "startTimeLocal": "ISO8601 with offset",
          "endTimeLocal": "ISO8601 with offset"
        }
      ]
    }
  }
]

Response: 404 Not Found (parent not found)
```

## Global Error Handling

The `HttpExceptionFilter` maps exceptions to standardized HTTP responses:

| Exception | HTTP Status | Response |
|-----------|------------|----------|
| BadRequestException | 400 | Invalid input, validation failures |
| NotFoundException | 404 | Resource not found |
| ConflictException | 409 | Booking overlap, duplicate booking |
| UnprocessableEntityException | 422 | Booking without sessions |
| ValidationError | 400 | Invalid DTO data |
| Other errors | 500 | Unexpected internal errors |

## Setup & Installation

### Prerequisites
- Node.js 22+
- PostgreSQL 16+
- Docker & Docker Compose (for containerized setup)

### Local Development

1. **Clone the repository**
   ```bash
   git clone https://github.com/Gobind557/learning-platform..git
   cd learning-platform
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials
   ```

4. **Start PostgreSQL** (using Docker or local installation)
   ```bash
   docker run -d \
     -e POSTGRES_USER=postgres \
     -e POSTGRES_PASSWORD=postgres \
     -e POSTGRES_DB=learning_platform \
     -p 5432:5432 \
     postgres:16-alpine
   ```

5. **Run migrations**
   ```bash
   npm run migration:run
   ```

6. **Start development server**
   ```bash
   npm run start:dev
   ```

   The API will be available at `http://localhost:3000`
   Swagger documentation at `http://localhost:3000/docs`

### Docker Compose Setup

1. **Start all services**
   ```bash
   docker-compose up -d
   ```

   The API will be available at `http://localhost:3000`
   Swagger documentation at `http://localhost:3000/docs`

2. **View logs**
   ```bash
   docker-compose logs -f api
   docker-compose logs -f postgres
   ```

3. **Stop services**
   ```bash
   docker-compose down
   ```

4. **Clean up (remove volumes)**
   ```bash
   docker-compose down -v
   ```

## Database Migrations

### Running Migrations
```bash
# Run pending migrations
npm run migration:run

# Revert last migration
npm run migration:revert
```

### Migration Files
Migrations are TypeScript files in `src/database/migrations/` that implement `MigrationInterface`.

The initial migration `1700000000000-CreateLearningPlatformSchema.ts` creates:
- All tables with proper types and constraints
- Foreign key relationships
- Unique and check constraints
- Indexes for performance

## Testing

### Unit Tests
```bash
# Run all unit tests
npm run test:unit

# Run unit tests with coverage
npm run test:unit -- --coverage

# Run specific test file
npm run test:unit -- booking-conflict.detector
```

Unit tests include:
- BookingConflictDetector with 10+ edge cases
- Timezone conversion logic
- Validation decorators

### Integration/E2E Tests
```bash
# Run E2E tests (requires running database)
npm run test:e2e

# Run specific E2E test suite
npm run test:e2e -- booking.e2e-spec

# Run with coverage
npm run test:e2e -- --coverage
```

E2E tests cover:
- Offering CRUD operations
- Session creation with timezone conversion
- Booking success scenarios
- Booking conflict detection (409)
- Resource not found (404)
- Validation errors (400)
- Concurrency scenarios (pessimistic locking)
- Empty offerings/bookings

### Test Coverage Goals
- Unit tests: 90%+ coverage for business logic
- E2E tests: All happy paths and error cases
- Concurrency tests: Serialization and conflict handling

## Build and Deployment

### Build for Production
```bash
npm run build
```

This compiles TypeScript to JavaScript in the `dist/` directory.

### Start Production Server
```bash
npm run start:prod
```

### Docker Build
```bash
# Build Docker image
docker build -t learning-platform-api:1.0.0 .

# Run container
docker run -d \
  -e DB_HOST=postgres \
  -e DB_USERNAME=postgres \
  -e DB_PASSWORD=postgres \
  -e DB_NAME=learning_platform \
  -p 3000:3000 \
  learning-platform-api:1.0.0
```

## Code Quality

### Linting
```bash
npm run lint
```

### Code Formatting
```bash
npm run format
```

## API Documentation

Swagger/OpenAPI documentation is available at `/docs` when the server is running.

All endpoints are documented with:
- Request/response schemas
- Parameter descriptions
- Example values
- HTTP status codes
- Error responses

## Project Assumptions

1. **UUID Usage**: UUIDs are used for all primary keys (production best practice).
2. **Timezone Validation**: IANA timezone validation using Luxon's `IANAZone.isValidZone()`.
3. **Teacher-Local Session Input**: Teachers create sessions in their local timezone; the timezone is the source of truth from the Teacher record.
4. **Parent-Local Session Output**: Parents view sessions in their local timezone retrieved from the Parent record.
5. **UTC Storage**: All timestamps are stored in UTC (`timestamptz`) for consistency and cross-timezone queries.
6. **Pessimistic Locking**: Optimistic locking (version columns) is not used; pessimistic locking with row-level locks ensures correct conflict detection.
7. **Booking Constraint**: A parent can only book each offering once (enforced by unique constraint).
8. **Session Boundaries**: Sessions that touch at boundaries (end of one = start of another) are not considered overlapping.

## Contributing

1. Follow the existing code style and patterns.
2. Write tests for new features.
3. Run linting and formatting before committing.
4. Ensure all tests pass and coverage targets are met.

## License

UNLICENSED

## Support

For issues, questions, or contributions, please refer to the GitHub repository.
