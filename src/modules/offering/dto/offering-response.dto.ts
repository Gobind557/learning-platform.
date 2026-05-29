import { ApiProperty } from '@nestjs/swagger';

export class SessionResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ example: '2026-06-01T14:00:00.000Z' })
  startTimeUtc: string;

  @ApiProperty({ example: '2026-06-01T15:00:00.000Z' })
  endTimeUtc: string;

  @ApiProperty({ example: '2026-06-01T19:30:00.000+05:30' })
  startTimeLocal?: string;

  @ApiProperty({ example: '2026-06-01T20:30:00.000+05:30' })
  endTimeLocal?: string;
}

export class OfferingResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  courseId: string;

  @ApiProperty()
  teacherId: string;

  @ApiProperty()
  createdAt: string;

  @ApiProperty({ type: [SessionResponseDto] })
  sessions: SessionResponseDto[];
}
