import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createE2eApp, user } from './e2e-setup';

describe('Buy requests HTTP API (e2e)', () => {
  let app: INestApplication;
  let prisma: Awaited<ReturnType<typeof createE2eApp>>['prisma'];
  let token: string;

  beforeAll(async () => {
    ({ app, prisma } = await createE2eApp());
    token = await app.get(JwtService).signAsync({ sub: 'buyer-1' });
  });
  afterAll(() => app.close());

  it('rejects unauthenticated requests', async () => {
    await request(app.getHttpServer()).get('/api/v1/buy-requests').expect(401);
  });

  it('creates a request for an authenticated buyer', async () => {
    const listingId = '47cb4821-d0b9-4612-8650-7c8e9cccb41f';
    prisma.user.findUnique.mockResolvedValue(user('buyer-1', 'BUYER'));
    prisma.listing.findUnique.mockResolvedValue({ id: listingId, status: 'ACTIVE', quantity: 100 });
    prisma.buyRequest.aggregate.mockResolvedValue({ _sum: { quantity: 0 } });
    prisma.buyRequest.create.mockResolvedValue({ id: 'request-1', listingId, buyerId: 'buyer-1' });

    await request(app.getHttpServer())
      .post('/api/v1/buy-requests')
      .set('Authorization', `Bearer ${token}`)
      .send({ listingId, quantity: 25, offeredPricePerUnit: 2.5 })
      .expect(201);
  });
});
