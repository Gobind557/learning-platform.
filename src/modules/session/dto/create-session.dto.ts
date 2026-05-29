import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';
import { IsAfterProperty } from '../../../common/validators/is-after-property.decorator';
import { IsLocalDateTime } from '../../../common/validators/is-local-date-time.decorator';

export class CreateSessionDto {
  @ApiProperty({
    description: 'Teacher-local ISO datetime without offset. Teacher timezone is read from teacher profile.',
    example: '2026-06-01T09:00:00',
  })
  @IsNotEmpty()
  @IsLocalDateTime()
  startLocalDateTime: string;

  @ApiProperty({
    description: 'Teacher-local ISO datetime without offset. Must be after startLocalDateTime.',
    example: '2026-06-01T10:00:00',
  })
  @IsNotEmpty()
  @IsLocalDateTime()
  @IsAfterProperty('startLocalDateTime')
  endLocalDateTime: string;
}
