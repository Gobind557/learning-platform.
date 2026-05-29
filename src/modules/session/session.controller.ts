import { Body, Controller, Param, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ParseUuidPipe } from '../../common/pipes/parse-uuid.pipe';
import { CreateSessionDto } from './dto/create-session.dto';
import { Session } from './entities/session.entity';
import { SessionService } from './session.service';

@ApiTags('sessions')
@Controller('offerings/:offeringId/sessions')
export class SessionController {
  constructor(private readonly sessionService: SessionService) {}

  @Post()
  @ApiOperation({ summary: 'Create a session for an offering using teacher-local time' })
  @ApiCreatedResponse({ type: Session })
  createForOffering(
    @Param('offeringId', ParseUuidPipe) offeringId: string,
    @Body() dto: CreateSessionDto,
  ): Promise<Session> {
    return this.sessionService.createForOffering(offeringId, dto);
  }
}
