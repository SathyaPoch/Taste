import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createE2eApp, user } from './e2e-setup';

describe('Chat HTTP API (e2e)', () => {
  let app: INestApplication;
  let prisma: Awaited<ReturnType<typeof createE2eApp>>['prisma'];
  let token: string;

  beforeAll(async () => {
    ({ app, prisma } = await createE2eApp());
    token = await app.get(JwtService).signAsync({ sub: 'buyer-1' });
  });
  afterAll(() => app.close());

  it('requires authentication for conversations', async () => {
    await request(app.getHttpServer()).get('/api/v1/chat/conversations').expect(401);
  });

  it('returns conversations for the authenticated user', async () => {
    prisma.user.findUnique.mockResolvedValue(user('buyer-1', 'BUYER'));
    prisma.conversation.findMany.mockResolvedValue([]);
    await request(app.getHttpServer())
      .get('/api/v1/chat/conversations')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect([]);
  });
});
