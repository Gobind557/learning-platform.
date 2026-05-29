import { registerDecorator, ValidationArguments, ValidationOptions } from 'class-validator';
import { DateTime } from 'luxon';

export function IsAfterProperty(
  relatedPropertyName: string,
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (object: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isAfterProperty',
      target: object.constructor,
      propertyName: propertyName.toString(),
      constraints: [relatedPropertyName],
      options: validationOptions,
      validator: {
        validate(value: unknown, args: ValidationArguments): boolean {
          const [relatedProperty] = args.constraints as string[];
          const relatedValue = (args.object as Record<string, unknown>)[relatedProperty];
          if (typeof value !== 'string' || typeof relatedValue !== 'string') {
            return false;
          }
          const current = DateTime.fromISO(value);
          const related = DateTime.fromISO(relatedValue);
          return current.isValid && related.isValid && current > related;
        },
        defaultMessage(args: ValidationArguments): string {
          const [relatedProperty] = args.constraints as string[];
          return `${args.property} must be after ${relatedProperty}`;
        },
      },
    });
  };
}
