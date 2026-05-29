import { registerDecorator, ValidationArguments, ValidationOptions } from 'class-validator';
import { DateTime } from 'luxon';

export function IsLocalDateTime(validationOptions?: ValidationOptions): PropertyDecorator {
  return (object: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isLocalDateTime',
      target: object.constructor,
      propertyName: propertyName.toString(),
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          if (typeof value !== 'string') {
            return false;
          }
          const parsed = DateTime.fromISO(value, { setZone: false });
          return parsed.isValid && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(value);
        },
        defaultMessage(args: ValidationArguments): string {
          return `${args.property} must be an ISO local datetime without timezone offset`;
        },
      },
    });
  };
}
