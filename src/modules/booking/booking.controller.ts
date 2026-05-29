import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ParseUuidPipe } from '../../common/pipes/parse-uuid.pipe';
import { BookingService } from './booking.service';
import { BookingResponseDto } from './dto/booking-response.dto';
import { CreateBookingDto } from './dto/create-booking.dto';

@ApiTags('bookings')
@Controller()
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  @Post('bookings')
  @ApiOperation({ summary: 'Book an offering for a parent' })
  @ApiCreatedResponse({ type: BookingResponseDto })
  create(@Body() dto: CreateBookingDto): Promise<BookingResponseDto> {
    return this.bookingService.create(dto);
  }

  @Get('parents/:parentId/bookings')
  @ApiOperation({ summary: "List a parent's bookings with sessions in parent-local time" })
  @ApiOkResponse({ type: [BookingResponseDto] })
  listForParent(@Param('parentId', ParseUuidPipe) parentId: string): Promise<BookingResponseDto[]> {
    return this.bookingService.listForParent(parentId);
  }
}
