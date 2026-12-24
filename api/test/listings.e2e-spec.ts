import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createE2eApp, user } from './e2e-setup';

describe('Listings HTTP API (e2e)', () => {
  let app: INestApplication;
  let prisma: Awaited<ReturnType<typeof createE2eApp>>['prisma'];
  let token: string;

  beforeAll(async () => {
    ({ app, prisma } = await createE2eApp());
    token = await app.get(JwtService).signAsync({ sub: 'farmer-1' });
  });
  afterAll(() => app.close());

  it('lists active listings publicly with transformed pagination', async () => {
    prisma.listing.findMany.mockResolvedValue([]);
    await request(app.getHttpServer()).get('/api/v1/listings?page=2&limit=5').expect(200).expect([]);
    expect(prisma.listing.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 5, take: 5 }));
  });

  it('requires a farmer bearer token to create a listing', async () => {
    prisma.user.findUnique.mockResolvedValue(user('farmer-1', 'FARMER'));
    prisma.listing.create.mockResolvedValue({ id: 'listing-1', cropName: 'Rice' });
    await request(app.getHttpServer())
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${token}`)
      .send({ cropName: 'Rice', quantity: 100, unit: 'kg', pricePerUnit: 2.5, location: 'Phnom Penh', availableAt: '2026-12-30', imageData: 'data:image/png;base64,AA==' })
      .expect(201);
  });

  it('rejects listing creation without a bearer token', async () => {
    await request(app.getHttpServer()).post('/api/v1/listings').send({ cropName: 'Rice' }).expect(401);
  });
});
