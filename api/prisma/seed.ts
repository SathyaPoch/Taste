import { PrismaClient, UserRole, ListingStatus, BuyRequestStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const demoPasswordHash = await bcrypt.hash('taste-demo-123', 12);
  const farmer = await prisma.user.upsert({
    where: { phone: '+85512345001' },
    update: { passwordHash: demoPasswordHash },
    create: { name: 'Sample Farmer', phone: '+85512345001', role: UserRole.FARMER, passwordHash: demoPasswordHash },
  });
  const buyer = await prisma.user.upsert({
    where: { phone: '+85512345002' },
    update: { passwordHash: demoPasswordHash },
    create: { name: 'Sample Buyer', phone: '+85512345002', role: UserRole.BUYER, passwordHash: demoPasswordHash },
  });
  await prisma.user.upsert({
    where: { phone: '+85512345003' },
    update: { passwordHash: demoPasswordHash },
    create: { name: 'Sample Admin', phone: '+85512345003', role: UserRole.ADMIN, passwordHash: demoPasswordHash },
  });
  const sampleUsers = await Promise.all([
    ['+85512345004', 'User A'],
    ['+85512345005', 'User B'],
    ['+85512345006', 'User C'],
    ['+85512345007', 'Farmer Applicant 1'],
    ['+85512345008', 'Farmer Applicant 2'],
  ].map(([phone, name]) => prisma.user.upsert({
    where: { phone },
    update: { name, passwordHash: demoPasswordHash },
    create: { name, phone, role: UserRole.BUYER, passwordHash: demoPasswordHash },
  })));

  const existingListings = await prisma.listing.findMany({
    where: { farmerId: farmer.id, cropName: 'Mango', location: 'Kampong Cham' },
    orderBy: { createdAt: 'asc' },
  });
  const listing = existingListings[0] ?? await prisma.listing.create({
    data: {
      farmerId: farmer.id,
      cropName: 'Mango',
      quantity: 250,
      unit: 'kg',
      pricePerUnit: 1.25,
      location: 'Kampong Cham',
      availableAt: new Date('2027-01-15T00:00:00.000Z'),
      status: ListingStatus.ACTIVE,
    },
  });

  const additionalListings = [
    { cropName: 'Avocado', quantity: 150, unit: 'kg', pricePerUnit: 2.0, location: 'Kampong Cham' },
    { cropName: 'Kiwi', quantity: 100, unit: 'kg', pricePerUnit: 4.5, location: 'Kampong Cham' },
  ];
  for (const product of additionalListings) {
    const existing = await prisma.listing.findFirst({
      where: { farmerId: farmer.id, cropName: product.cropName, location: product.location },
    });
    if (!existing) {
      await prisma.listing.create({
        data: {
          farmerId: farmer.id,
          ...product,
          availableAt: new Date('2027-01-15T00:00:00.000Z'),
          status: ListingStatus.ACTIVE,
        },
      });
    }
  }

  if (existingListings.length > 1) {
    const duplicateIds = existingListings.slice(1).map(({ id }) => id);
    await prisma.buyRequest.deleteMany({ where: { listingId: { in: duplicateIds } } });
    await prisma.listing.deleteMany({ where: { id: { in: duplicateIds } } });
  }

  await prisma.buyRequest.deleteMany({ where: { listingId: listing.id, buyerId: buyer.id } });

  await prisma.buyRequest.create({
    data: {
      listingId: listing.id,
      buyerId: buyer.id,
      quantity: 50,
      offeredPricePerUnit: 1.2,
      status: BuyRequestStatus.PENDING,
    },
  });

  for (const sampleUser of sampleUsers) {
    const existing = await prisma.conversation.findFirst({
      where: {
        AND: [
          { participants: { some: { userId: farmer.id } } },
          { participants: { some: { userId: sampleUser.id } } },
          { participants: { every: { userId: { in: [farmer.id, sampleUser.id] } } } },
        ],
      },
    });
    if (!existing) {
      await prisma.conversation.create({ data: {
        participants: { create: [{ userId: farmer.id }, { userId: sampleUser.id }] },
        messages: { create: { senderId: sampleUser.id, text: 'I am interested in your produce.' } },
      } });
    }
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
