import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID, MaxLength } from 'class-validator';

export class CreateOfferingDto {
  @ApiProperty({ example: 'c62a1ef0-cf47-4b55-b7e2-98859b8f15d9' })
  @IsUUID()
  courseId: string;

  @ApiProperty({ example: 'Beginner Algebra - Spring Section' })
  @IsNotEmpty()
  @MaxLength(200)
  name: string;
}
