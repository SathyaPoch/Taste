import { ForbiddenException } from '@nestjs/common';
import { asPrismaService, createPrismaMock } from '../testing/prisma-mock';
import { ListingsService } from './listings.service';

describe('ListingsService', () => {
  it('prevents another farmer from changing the listing price', async () => {
    const prisma = createPrismaMock();
    const service = new ListingsService(asPrismaService(prisma));
    const id = '4fb25cf5-fd85-4991-8253-fb7d943a22d0';
    prisma.listing.findUnique.mockResolvedValue({ id, farmerId: 'farmer-1' });

    await expect(service.update(id, { pricePerUnit: 5 }, { id: 'farmer-2', role: 'FARMER' }))
      .rejects.toThrow(ForbiddenException);
    expect(prisma.listing.update).not.toHaveBeenCalled();
  });
});
