import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { RequestUser } from '../common/current-user';
import { assertUuid } from '../common/uuid';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(actor: RequestUser) {
    this.requireAdmin(actor);
    return this.prisma.user.findMany({
      select: { id: true, name: true, phone: true, role: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(dto: CreateUserDto, actor: RequestUser) {
    this.requireAdmin(actor);
    try { return await this.prisma.user.create({
      data: dto,
      select: { id: true, name: true, phone: true, role: true, createdAt: true },
    }); }
    catch (error) { this.mapWriteError(error); }
  }

  async findOne(id: string, actor: RequestUser) {
    assertUuid(id);
    if (actor.role !== 'ADMIN' && actor.id !== id) throw new ForbiddenException();
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, phone: true, email: true, role: true, location: true, bio: true, businessName: true, avatarData: true, createdAt: true },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async update(id: string, dto: UpdateUserDto, actor: RequestUser) {
    assertUuid(id);
    if (actor.role !== 'ADMIN' && actor.id !== id) throw new ForbiddenException();
    try { return await this.prisma.user.update({
      where: { id },
      data: dto,
      select: { id: true, name: true, phone: true, email: true, role: true, location: true, bio: true, businessName: true, avatarData: true, createdAt: true },
    }); }
    catch (error) { this.mapWriteError(error); }
  }

  async remove(id: string, actor: RequestUser): Promise<void> {
    this.requireAdmin(actor);
    assertUuid(id);
    try { await this.prisma.user.delete({ where: { id } }); }
    catch (error) { this.mapWriteError(error); }
  }

  async revokeFarmer(id: string, actor: RequestUser) {
    this.requireAdmin(actor);
    assertUuid(id);
    const farmer = await this.prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
    if (!farmer) throw new NotFoundException('User not found');
    if (farmer.role !== 'FARMER') throw new ConflictException('This account does not have farmer privileges');
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: { role: 'BUYER' },
        select: { id: true, name: true, phone: true, role: true, createdAt: true },
      });
      await tx.farmerVerification.updateMany({
        where: { userId: id, status: 'APPROVED' },
        data: { status: 'REVOKED' },
      });
      return user;
    });
  }

  private requireAdmin(actor: RequestUser) {
    if (actor.role !== 'ADMIN') throw new ForbiddenException();
  }

  private mapWriteError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') throw new ConflictException('Phone number is already in use');
      if (error.code === 'P2025') throw new NotFoundException('User not found');
      if (error.code === 'P2003' || error.code === 'P2014') throw new ConflictException('User is referenced by existing records');
    }
    throw error;
  }
}
