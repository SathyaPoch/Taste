import { asPrismaService, createPrismaMock } from '../testing/prisma-mock';
import { FarmerVerificationsService } from './farmer-verifications.service';

describe('FarmerVerificationsService', () => {
  it('promotes the applicant when an admin approves the verification', async () => {
    const prisma = createPrismaMock();
    const service = new FarmerVerificationsService(asPrismaService(prisma));
    const id = 'c92d711b-aa10-4b92-8fd6-803ca81e6be4';
    const approved = { id, userId: 'applicant-1', status: 'APPROVED' };
    prisma.farmerVerification.update.mockResolvedValue(approved);
    prisma.farmerVerification.findUniqueOrThrow.mockResolvedValue(approved);

    await service.update(id, { status: 'APPROVED' }, { id: 'admin-1', role: 'ADMIN' });
    expect(prisma.farmerVerification.update).toHaveBeenCalledWith({
      where: { id }, data: { status: 'APPROVED' },
    });
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: approved.userId }, data: { role: 'FARMER' },
    });
  });
});
