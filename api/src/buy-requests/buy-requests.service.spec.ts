import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import type { RequestUser } from '../common/current-user';
import { asPrismaService, createPrismaMock, type PrismaMock } from '../testing/prisma-mock';
import { BuyRequestsService } from './buy-requests.service';

describe('BuyRequestsService', () => {
  const buyer: RequestUser = { id: 'buyer-1', role: 'BUYER' };
  const farmer: RequestUser = { id: 'farmer-1', role: 'FARMER' };
  const admin: RequestUser = { id: 'admin-1', role: 'ADMIN' };
  const listingId = '1c436bb3-bdc9-4b84-838a-cf423322f504';
  const id = '6efc12aa-d44b-4f8c-9284-4a6e0e8d3a17';
  const listing = { id: listingId, farmerId: farmer.id, quantity: 100, status: 'ACTIVE' };
  const offer = { listingId, quantity: 30, offeredPricePerUnit: 2 };
  const pending = { ...offer, id, buyerId: buyer.id, listing, status: 'PENDING' };

  let prisma: PrismaMock;
  let service: BuyRequestsService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new BuyRequestsService(asPrismaService(prisma));
  });

  describe('create', () => {
    it('rejects 31 kg when 70 of 100 kg are already committed', async () => {
      prisma.listing.findUnique.mockResolvedValue(listing);
      prisma.buyRequest.aggregate.mockResolvedValue({ _sum: { quantity: 70 } });

      await expect(service.create({ ...offer, quantity: 31 }, buyer)).rejects.toThrow(ConflictException);

      expect(prisma.buyRequest.aggregate).toHaveBeenCalledWith({
        where: { listingId, status: { in: ['ACCEPTED', 'COMPLETED'] } },
        _sum: { quantity: true },
      });
      expect(prisma.buyRequest.create).not.toHaveBeenCalled();
    });

    it('lets the buyer request exactly the remaining 30 kg', async () => {
      prisma.listing.findUnique.mockResolvedValue(listing);
      prisma.buyRequest.aggregate.mockResolvedValue({ _sum: { quantity: 70 } });
      prisma.buyRequest.create.mockResolvedValue(pending);

      await expect(service.create(offer, buyer)).resolves.toEqual(pending);
      expect(prisma.buyRequest.create).toHaveBeenCalledWith({ data: { ...offer, buyerId: buyer.id } });
    });

    it('rejects a farmer trying to submit a buy request', async () => {
      await expect(service.create(offer, farmer)).rejects.toThrow(ForbiddenException);
      expect(prisma.buyRequest.create).not.toHaveBeenCalled();
    });

    it('rejects a missing listing', async () => {
      prisma.listing.findUnique.mockResolvedValue(null);
      await expect(service.create(offer, buyer)).rejects.toThrow(NotFoundException);
    });

    it('rejects a closed listing even if it has enough stock', async () => {
      prisma.listing.findUnique.mockResolvedValue({ ...listing, status: 'CLOSED' });
      prisma.buyRequest.aggregate.mockResolvedValue({ _sum: { quantity: null } });
      await expect(service.create(offer, buyer)).rejects.toThrow(ConflictException);
      expect(prisma.buyRequest.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it.each([
      [buyer, { buyerId: buyer.id }],
      [farmer, { listing: { farmerId: farmer.id } }],
      [admin, {}],
    ] as const)('applies the status filter and ownership rules for %o', async (actor, scope) => {
      await service.findAll('PENDING', actor);
      expect(prisma.buyRequest.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { status: 'PENDING', ...scope } }),
      );
    });
  });

  describe('findOne', () => {
    it('prevents another buyer from viewing the request', async () => {
      prisma.buyRequest.findUnique.mockResolvedValue(pending);
      await expect(service.findOne(id, { ...buyer, id: 'buyer-2' })).rejects.toThrow(ForbiddenException);
    });

    it('allows the listing owner to view the request', async () => {
      prisma.buyRequest.findUnique.mockResolvedValue(pending);
      await expect(service.findOne(id, farmer)).resolves.toEqual(pending);
    });
  });

  describe('update', () => {
    beforeEach(() => {
      prisma.buyRequest.findUnique.mockResolvedValue(pending);
    });

    it('lets the buyer change a pending offer', async () => {
      await service.update(id, { offeredPricePerUnit: 3 }, buyer);
      expect(prisma.buyRequest.update).toHaveBeenCalledWith({
        where: { id }, data: { offeredPricePerUnit: 3 },
      });
    });

    it('prevents buyers from accepting their own requests', async () => {
      await expect(service.update(id, { status: 'ACCEPTED' }, buyer)).rejects.toThrow(BadRequestException);
      expect(prisma.buyRequest.update).not.toHaveBeenCalled();
    });

    it('prevents the farmer from changing the buyer’s price', async () => {
      await expect(service.update(id, { offeredPricePerUnit: 4 }, farmer)).rejects.toThrow(BadRequestException);
      expect(prisma.buyRequest.update).not.toHaveBeenCalled();
    });

    it('prevents another farmer from rejecting the request', async () => {
      const otherFarmer = { ...farmer, id: 'farmer-2' };
      await expect(service.update(id, { status: 'REJECTED' }, otherFarmer)).rejects.toThrow(ForbiddenException);
      expect(prisma.buyRequest.update).not.toHaveBeenCalled();
    });

    it('requires acceptance before completion', async () => {
      await expect(service.update(id, { status: 'COMPLETED' }, farmer)).rejects.toThrow(ConflictException);
      expect(prisma.buyRequest.update).not.toHaveBeenCalled();
    });

    it('lets the listing owner accept a request that still fits the stock', async () => {
      prisma.buyRequest.aggregate.mockResolvedValue({ _sum: { quantity: 70 } });
      await service.update(id, { status: 'ACCEPTED' }, farmer);
      expect(prisma.buyRequest.update).toHaveBeenCalledWith({ where: { id }, data: { status: 'ACCEPTED' } });
    });

    it('rechecks stock at acceptance when only 29 kg remain for a 30 kg request', async () => {
      prisma.buyRequest.aggregate.mockResolvedValue({ _sum: { quantity: 71 } });
      await expect(service.update(id, { status: 'ACCEPTED' }, farmer)).rejects.toThrow(ConflictException);
      expect(prisma.buyRequest.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('lets the buyer cancel a pending request', async () => {
      prisma.buyRequest.findUnique.mockResolvedValue(pending);
      await service.remove(id, buyer);
      expect(prisma.buyRequest.delete).toHaveBeenCalledWith({ where: { id } });
    });

    it('prevents the buyer from deleting an accepted request', async () => {
      prisma.buyRequest.findUnique.mockResolvedValue({ ...pending, status: 'ACCEPTED' });
      await expect(service.remove(id, buyer)).rejects.toThrow(ConflictException);
      expect(prisma.buyRequest.delete).not.toHaveBeenCalled();
    });

    it('prevents the farmer from deleting the buyer’s request', async () => {
      prisma.buyRequest.findUnique.mockResolvedValue(pending);
      await expect(service.remove(id, farmer)).rejects.toThrow(ForbiddenException);
      expect(prisma.buyRequest.delete).not.toHaveBeenCalled();
    });
  });
});
