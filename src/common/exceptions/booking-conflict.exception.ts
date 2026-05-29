import { ConflictException } from '@nestjs/common';

export class BookingConflictException extends ConflictException {
  constructor(message = 'Offering sessions overlap with an existing booking') {
    super(message);
  }
}
