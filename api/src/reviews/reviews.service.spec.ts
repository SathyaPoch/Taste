import { asPrismaService, createPrismaMock } from '../testing/prisma-mock';
import { ReviewsService } from './reviews.service';

describe('ReviewsService', () => {
  it('uses the listing and reviewer together to update an existing review', async () => {
    const prisma = createPrismaMock();
    const service = new ReviewsService(asPrismaService(prisma));
    const listingId = 'bab538c7-e875-4452-92b8-71c19c1b2099';
    prisma.listing.findUnique.mockResolvedValue({ id: listingId });

    await service.upsertForListing(listingId, { rating: 5, text: '  Fresh!  ' }, { id: 'buyer-1', role: 'BUYER' });
    expect(prisma.review.upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { listingId_reviewerId: { listingId, reviewerId: 'buyer-1' } },
      update: expect.objectContaining({ rating: 5, text: 'Fresh!' }),
    }));
  });
});
