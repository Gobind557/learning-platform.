import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CreateBookingDto {
  @ApiProperty({ example: '03d9cfe9-6c4d-45f5-a50a-1a4a04a225c7' })
  @IsUUID()
  parentId: string;

  @ApiProperty({ example: '8225bd85-afaa-4536-a12f-629b0f62064d' })
  @IsUUID()
  offeringId: string;
}
