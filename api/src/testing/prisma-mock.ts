import type { Prisma } from '@prisma/client';
import type { PrismaService } from '../prisma/prisma.service';

// Call once per test so mock responses and call history stay isolated.
export function createPrismaMock() {
  const models = {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    listing: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    buyRequest: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      aggregate: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    farmerVerification: {
      findUnique: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      findMany: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    review: {
      findMany: jest.fn(),
      upsert: jest.fn(),
    },
    conversation: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    conversationParticipant: {
      findUnique: jest.fn(),
    },
    message: {
      findMany: jest.fn(),
      create: jest.fn(),
    },
  } satisfies {
    [Model in Uncapitalize<Prisma.ModelName>]: Partial<Prisma.TransactionClient[Model]>;
  };

  return {
    ...models,
    // Transaction callbacks use the same mocks that the test configured.
    $transaction: jest.fn(async (run: (tx: typeof models) => Promise<unknown>) => run(models)),
  };
}

export type PrismaMock = ReturnType<typeof createPrismaMock>;

// Only the service constructor needs the full Prisma type. Tests keep the Jest methods.
export function asPrismaService(mock: PrismaMock): PrismaService {
  return mock as unknown as PrismaService;
}
