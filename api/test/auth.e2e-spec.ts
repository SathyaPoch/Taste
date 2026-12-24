import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { createE2eApp } from './e2e-setup';

describe('Auth HTTP API (e2e)', () => {
  let app: INestApplication;
  let prisma: Awaited<ReturnType<typeof createE2eApp>>['prisma'];

  beforeAll(async () => ({ app, prisma } = await createE2eApp()));
  afterAll(() => app.close());

  it('signs up a buyer and returns a bearer token', async () => {
    prisma.user.create.mockResolvedValue({ id: 'buyer-1', name: 'Buyer', phone: '+85512345678', role: 'BUYER' });

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/signup')
      .send({ name: 'Buyer', phone: '+85512345678', password: 'password123' })
      .expect(201);

    expect(response.body).toEqual(expect.objectContaining({ tokenType: 'Bearer', accessToken: expect.any(String) }));
    expect(response.body.user).toEqual(expect.objectContaining({ id: 'buyer-1', role: 'BUYER' }));
  });

  it('rejects invalid login credentials', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ phone: '+85512345678', password: 'password123' })
      .expect(401);
  });

  it('rejects malformed signup payloads through the global validation pipe', async () => {
    await request(app.getHttpServer()).post('/api/v1/auth/signup').send({ name: '', password: 'short' }).expect(400);
  });
});
