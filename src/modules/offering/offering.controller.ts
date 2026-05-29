import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ParseUuidPipe } from '../../common/pipes/parse-uuid.pipe';
import { CreateOfferingDto } from './dto/create-offering.dto';
import { OfferingResponseDto } from './dto/offering-response.dto';
import { Offering } from './entities/offering.entity';
import { OfferingService } from './offering.service';

@ApiTags('offerings')
@Controller()
export class OfferingController {
  constructor(private readonly offeringService: OfferingService) {}

  @Post('teachers/:teacherId/offerings')
  @ApiOperation({ summary: 'Create an offering for a teacher' })
  @ApiCreatedResponse({ type: Offering })
  createForTeacher(
    @Param('teacherId', ParseUuidPipe) teacherId: string,
    @Body() dto: CreateOfferingDto,
  ): Promise<Offering> {
    return this.offeringService.createForTeacher(teacherId, dto);
  }

  @Get('teachers/:teacherId/offerings')
  @ApiOperation({ summary: 'List offerings for a teacher' })
  @ApiOkResponse({ type: [OfferingResponseDto] })
  listForTeacher(@Param('teacherId', ParseUuidPipe) teacherId: string): Promise<OfferingResponseDto[]> {
    return this.offeringService.listForTeacher(teacherId);
  }

  @Get('offerings')
  @ApiOperation({ summary: "List offerings with sessions converted to a parent's timezone" })
  @ApiQuery({ name: 'parentId', required: true })
  @ApiOkResponse({ type: [OfferingResponseDto] })
  listForParent(@Query('parentId', ParseUuidPipe) parentId: string): Promise<OfferingResponseDto[]> {
    return this.offeringService.listForParent(parentId);
  }
}
