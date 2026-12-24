import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createE2eApp, user } from './e2e-setup';

describe('Farmer verification HTTP API (e2e)', () => {
  let app: INestApplication;
  let prisma: Awaited<ReturnType<typeof createE2eApp>>['prisma'];
  let token: string;

  beforeAll(async () => {
    ({ app, prisma } = await createE2eApp());
    token = await app.get(JwtService).signAsync({ sub: 'buyer-1' });
  });
  afterAll(() => app.close());

  it('allows an authenticated buyer to view their own verification', async () => {
    prisma.user.findUnique.mockResolvedValue(user('buyer-1', 'BUYER'));
    prisma.farmerVerification.findUnique.mockResolvedValue(null);
    await request(app.getHttpServer()).get('/api/v1/farmer-verifications/me').set('Authorization', `Bearer ${token}`).expect(200);
  });

  it('protects the admin verification list with role checks', async () => {
    prisma.user.findUnique.mockResolvedValue(user('buyer-1', 'BUYER'));
    await request(app.getHttpServer()).get('/api/v1/farmer-verifications').set('Authorization', `Bearer ${token}`).expect(403);
  });
});
