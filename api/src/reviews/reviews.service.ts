import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { assertUuid } from '../common/uuid';
import type { RequestUser } from '../common/current-user';
import { UpsertReviewDto } from './dto/upsert-review.dto';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async findForListing(listingId: string) {
    assertUuid(listingId);
    const listing = await this.prisma.listing.findUnique({ where: { id: listingId }, select: { id: true } });
    if (!listing) throw new NotFoundException('Listing not found');
    return this.prisma.review.findMany({
      where: { listingId },
      include: { reviewer: { select: { id: true, name: true, avatarData: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async upsertForListing(listingId: string, dto: UpsertReviewDto, actor: RequestUser) {
    assertUuid(listingId);
    const listing = await this.prisma.listing.findUnique({ where: { id: listingId }, select: { id: true } });
    if (!listing) throw new NotFoundException('Listing not found');
    return this.prisma.review.upsert({
      where: { listingId_reviewerId: { listingId, reviewerId: actor.id } },
      create: { listingId, reviewerId: actor.id, rating: dto.rating, text: dto.text.trim(), imageData: dto.imageData ?? null },
      update: { rating: dto.rating, text: dto.text.trim(), imageData: dto.imageData ?? null },
      include: { reviewer: { select: { id: true, name: true, avatarData: true } } },
    });
  }
}
