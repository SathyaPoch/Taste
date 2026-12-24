import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ListingStatus, Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { RequestUser } from '../common/current-user';
import { assertUuid } from '../common/uuid';
import { CreateListingDto } from './dto/create-listing.dto';
import { UpdateListingDto } from './dto/update-listing.dto';

@Injectable()
export class ListingsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: { page?: number; limit?: number; cropName?: string; location?: string }) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException('page must be positive and limit must be between 1 and 100');
    }
    return this.prisma.listing.findMany({
      where: {
        status: ListingStatus.ACTIVE,
        ...(query.cropName ? { cropName: { contains: query.cropName, mode: 'insensitive' } } : {}),
        ...(query.location ? { location: { contains: query.location, mode: 'insensitive' } } : {}),
      },
      include: { farmer: { select: { id: true, name: true, location: true, bio: true, businessName: true, avatarData: true, createdAt: true } } },
      orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit,
    });
  }

  async create(dto: CreateListingDto, actor: RequestUser) {
    if (actor.role !== UserRole.FARMER) throw new ForbiddenException('Only farmers can create listings');
    return this.prisma.listing.create({ data: { ...dto, availableAt: new Date(dto.availableAt), farmerId: actor.id } });
  }

  async findOne(id: string) {
    assertUuid(id);
    const listing = await this.prisma.listing.findUnique({ where: { id }, include: { farmer: { select: { id: true, name: true, location: true, bio: true, businessName: true, avatarData: true, createdAt: true } } } });
    if (!listing) throw new NotFoundException('Listing not found');
    return listing;
  }

  async update(id: string, dto: UpdateListingDto, actor: RequestUser) {
    assertUuid(id);
    const listing = await this.prisma.listing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException('Listing not found');
    if (actor.role !== UserRole.ADMIN && listing.farmerId !== actor.id) throw new ForbiddenException();
    const data = { ...dto, ...(dto.availableAt ? { availableAt: new Date(dto.availableAt) } : {}) };
    try { return await this.prisma.listing.update({ where: { id }, data }); }
    catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw new NotFoundException('Listing not found');
      throw error;
    }
  }

  async remove(id: string, actor: RequestUser): Promise<void> {
    assertUuid(id);
    const listing = await this.prisma.listing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException('Listing not found');
    if (actor.role !== UserRole.ADMIN && listing.farmerId !== actor.id) throw new ForbiddenException();
    try { await this.prisma.listing.delete({ where: { id } }); }
    catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') throw new ConflictException('Listing has buy requests and cannot be deleted');
      throw error;
    }
  }
}
