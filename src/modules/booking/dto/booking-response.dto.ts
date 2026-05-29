import { ApiProperty } from '@nestjs/swagger';
import { OfferingResponseDto } from '../../offering/dto/offering-response.dto';

export class BookingResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  parentId: string;

  @ApiProperty()
  offeringId: string;

  @ApiProperty()
  createdAt: string;

  @ApiProperty({ type: OfferingResponseDto, required: false })
  offering?: OfferingResponseDto;
}
