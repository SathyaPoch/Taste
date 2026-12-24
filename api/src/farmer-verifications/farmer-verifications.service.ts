import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { FarmerVerificationStatus, Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { RequestUser } from '../common/current-user';
import { assertUuid } from '../common/uuid';
import { CreateFarmerVerificationDto } from './dto/create-farmer-verification.dto';
import { UpdateFarmerVerificationDto } from './dto/update-farmer-verification.dto';

@Injectable()
export class FarmerVerificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(actor: RequestUser) {
    this.requireAdmin(actor);
    return this.prisma.farmerVerification.findMany({
      include: { user: { select: { id: true, name: true, phone: true } } },
      orderBy: { submittedAt: 'desc' },
    });
  }

  async findMine(actor: RequestUser) {
    this.requireApplicant(actor);
    return this.prisma.farmerVerification.findUnique({ where: { userId: actor.id } });
  }

  async create(dto: CreateFarmerVerificationDto, actor: RequestUser) {
    this.requireApplicant(actor);
    const existing = await this.prisma.farmerVerification.findUnique({ where: { userId: actor.id } });
    if (existing?.status === FarmerVerificationStatus.FLAGGED) throw new ForbiddenException('This account cannot submit another verification request');
    if (existing?.status === FarmerVerificationStatus.APPROVED) throw new ConflictException('This farmer account is already approved');
    const data = {
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email ?? null,
      businessName: dto.businessName,
      farmLocation: dto.farmLocation,
      documents: dto.documents.map(({ name, mimeType, dataUrl }) => ({ name, mimeType, dataUrl })) as Prisma.InputJsonValue,
      comments: dto.comments ?? null,
      status: FarmerVerificationStatus.PENDING,
      submittedAt: new Date(),
    };
    return this.prisma.farmerVerification.upsert({
      where: { userId: actor.id },
      create: { ...data, userId: actor.id },
      update: data,
    });
  }

  async update(id: string, dto: UpdateFarmerVerificationDto, actor: RequestUser) {
    this.requireAdmin(actor);
    assertUuid(id);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const request = await tx.farmerVerification.update({
          where: { id },
          data: { status: dto.status },
        });
        if (dto.status === FarmerVerificationStatus.APPROVED) {
          await tx.user.update({ where: { id: request.userId }, data: { role: UserRole.FARMER } });
        }
        return tx.farmerVerification.findUniqueOrThrow({
          where: { id },
          include: { user: { select: { id: true, name: true, phone: true } } },
        });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Farmer verification request not found');
      }
      throw error;
    }
  }

  private requireAdmin(actor: RequestUser) {
    if (actor.role !== UserRole.ADMIN) throw new ForbiddenException();
  }

  private requireApplicant(actor: RequestUser) {
    if (actor.role !== UserRole.FARMER && actor.role !== UserRole.BUYER) {
      throw new ForbiddenException('Only buyer and farmer accounts can submit a verification request');
    }
  }
}
