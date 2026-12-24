import { ForbiddenException } from '@nestjs/common';
import { asPrismaService, createPrismaMock } from '../testing/prisma-mock';
import { UsersService } from './users.service';

describe('UsersService', () => {
  it('prevents a buyer from editing another user’s profile', async () => {
    const prisma = createPrismaMock();
    const service = new UsersService(asPrismaService(prisma));
    const id = '2728fe61-94aa-4260-9438-95bdf385e4da';

    await expect(service.update(id, { name: 'New name' }, { id: 'buyer-1', role: 'BUYER' }))
      .rejects.toThrow(ForbiddenException);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});
