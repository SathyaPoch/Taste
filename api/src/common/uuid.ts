import { BadRequestException } from '@nestjs/common';

export function assertUuid(value: string, label = 'id'): void {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
    throw new BadRequestException(`${label} must be a UUID`);
  }
}
