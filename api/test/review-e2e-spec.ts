import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { createE2eApp } from './e2e-setup';

describe('Reviews HTTP API (e2e)', () => {
  let app: INestApplication;
  let prisma: Awaited<ReturnType<typeof createE2eApp>>['prisma'];

  beforeAll(async () => ({ app, prisma } = await createE2eApp()));
  afterAll(() => app.close());

  it('returns reviews for an existing listing', async () => {
    const listingId = '47cb4821-d0b9-4612-8650-7c8e9cccb41f';
    prisma.listing.findUnique.mockResolvedValue({ id: listingId });
    prisma.review.findMany.mockResolvedValue([]);
    await request(app.getHttpServer()).get(`/api/v1/listings/${listingId}/reviews`).expect(200).expect([]);
  });

  it('rejects malformed listing UUIDs before querying Prisma', async () => {
    await request(app.getHttpServer()).get('/api/v1/listings/not-a-uuid/reviews').expect(400);
    expect(prisma.listing.findUnique).not.toHaveBeenCalled();
  });
});
