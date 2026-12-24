import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { BuyRequestStatus, ListingStatus, Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { RequestUser } from '../common/current-user';
import { assertUuid } from '../common/uuid';
import { CreateBuyRequestDto } from './dto/create-buy-request.dto';
import { UpdateBuyRequestDto } from './dto/update-buy-request.dto';

@Injectable()
export class BuyRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(status: BuyRequestStatus | undefined, actor: RequestUser) {
    const where: Prisma.BuyRequestWhereInput = { ...(status ? { status } : {}) };
    if (actor.role === UserRole.BUYER) where.buyerId = actor.id;
    else if (actor.role === UserRole.FARMER) where.listing = { farmerId: actor.id };
    else if (actor.role !== UserRole.ADMIN) throw new ForbiddenException();
    return this.prisma.buyRequest.findMany({ where, include: { listing: true, buyer: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' } });
  }

  async create(dto: CreateBuyRequestDto, actor: RequestUser) {
    if (actor.role !== UserRole.BUYER) throw new ForbiddenException('Only buyers can create buy requests');
    const listingId = dto.listingId;
    try {
      return await this.prisma.$transaction(async (tx) => {
        const listing = await tx.listing.findUnique({ where: { id: listingId } });
        if (!listing) throw new NotFoundException('Listing not found');
        if (listing.status !== ListingStatus.ACTIVE) throw new ConflictException('Listing is closed');
        const aggregate = await tx.buyRequest.aggregate({
          where: { listingId, status: { in: [BuyRequestStatus.ACCEPTED, BuyRequestStatus.COMPLETED] } },
          _sum: { quantity: true },
        });
        const remaining = Number(listing.quantity) - Number(aggregate._sum.quantity ?? 0);
        if (dto.quantity > remaining) throw new ConflictException('Requested quantity exceeds available quantity');
        return tx.buyRequest.create({ data: {
          listingId, buyerId: actor.id, quantity: dto.quantity,
          offeredPricePerUnit: dto.offeredPricePerUnit,
          ...(dto.deliveryDate ? { deliveryDate: new Date(dto.deliveryDate) } : {}),
        } });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') throw new BadRequestException('Invalid listing or buyer');
      throw error;
    }
  }

  async findOne(id: string, actor: RequestUser) {
    assertUuid(id);
    const request = await this.prisma.buyRequest.findUnique({ where: { id }, include: { listing: true, buyer: { select: { id: true, name: true } } } });
    if (!request) throw new NotFoundException('Buy request not found');
    this.assertCanView(request, actor);
    return request;
  }

  async update(id: string, dto: UpdateBuyRequestDto, actor: RequestUser) {
    assertUuid(id);
    const request = await this.prisma.buyRequest.findUnique({ where: { id }, include: { listing: true } });
    if (!request) throw new NotFoundException('Buy request not found');
    const buyerOwns = actor.role === UserRole.BUYER && request.buyerId === actor.id;
    const farmerOwns = actor.role === UserRole.FARMER && request.listing.farmerId === actor.id;
    if (!buyerOwns && !farmerOwns) throw new ForbiddenException();
    if (buyerOwns) {
      if (request.status !== BuyRequestStatus.PENDING) throw new ConflictException('Only pending requests can be edited');
      if (dto.status !== undefined) throw new BadRequestException('Buyers cannot set request status');
    }
    if (farmerOwns) {
      if (dto.quantity !== undefined || dto.offeredPricePerUnit !== undefined || dto.deliveryDate !== undefined) {
        throw new BadRequestException('Farmers may only update the request status');
      }
      const validTransition =
        (request.status === BuyRequestStatus.PENDING && (dto.status === BuyRequestStatus.ACCEPTED || dto.status === BuyRequestStatus.REJECTED)) ||
        (request.status === BuyRequestStatus.ACCEPTED && dto.status === BuyRequestStatus.COMPLETED);
      if (!validTransition) throw new ConflictException('Requests can be accepted or rejected while pending, then completed after acceptance');
    }

    if (dto.status === BuyRequestStatus.ACCEPTED) {
      return this.prisma.$transaction(async (tx) => {
        const accepted = await tx.buyRequest.aggregate({ where: { listingId: request.listingId, status: { in: [BuyRequestStatus.ACCEPTED, BuyRequestStatus.COMPLETED] } }, _sum: { quantity: true } });
        const remaining = Number(request.listing.quantity) - Number(accepted._sum.quantity ?? 0);
        if (Number(request.quantity) > remaining) throw new ConflictException('Requested quantity is no longer available');
        return tx.buyRequest.update({ where: { id }, data: { status: BuyRequestStatus.ACCEPTED } });
      });
    }
    return this.prisma.buyRequest.update({ where: { id }, data: {
      ...(dto.quantity !== undefined ? { quantity: dto.quantity } : {}),
      ...(dto.offeredPricePerUnit !== undefined ? { offeredPricePerUnit: dto.offeredPricePerUnit } : {}),
      ...(dto.deliveryDate !== undefined ? { deliveryDate: new Date(dto.deliveryDate) } : {}),
      ...(dto.status ? { status: dto.status } : {}),
    } });
  }

  async remove(id: string, actor: RequestUser): Promise<void> {
    assertUuid(id);
    const request = await this.prisma.buyRequest.findUnique({ where: { id } });
    if (!request) throw new NotFoundException('Buy request not found');
    if (actor.role !== UserRole.ADMIN && !(actor.role === UserRole.BUYER && request.buyerId === actor.id)) throw new ForbiddenException();
    if (actor.role !== UserRole.ADMIN && request.status !== BuyRequestStatus.PENDING) throw new ConflictException('Only pending requests can be deleted');
    await this.prisma.buyRequest.delete({ where: { id } });
  }

  private assertCanView(request: { buyerId: string; listing: { farmerId: string } }, actor: RequestUser) {
    if (actor.role !== UserRole.ADMIN && actor.id !== request.buyerId && actor.id !== request.listing.farmerId) throw new ForbiddenException();
  }
}
