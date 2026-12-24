import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import express from 'express';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { createPrismaMock, PrismaMock } from '../src/testing/prisma-mock';

export async function createE2eApp(): Promise<{ app: INestApplication; prisma: PrismaMock; jwt: JwtService }> {
  process.env.JWT_SECRET = 'e2e-test-secret';
  const prisma = createPrismaMock();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(prisma)
    .compile();

  const app = moduleRef.createNestApplication({ bodyParser: false });
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '8mb' }));
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.init();

  return { app, prisma, jwt: app.get(JwtService) };
}

export function user(id: string, role: 'BUYER' | 'FARMER' | 'ADMIN') {
  return { id, name: `${role} User`, phone: `+855${id.replace(/\\D/g, '').padStart(8, '0')}`, role };
}
