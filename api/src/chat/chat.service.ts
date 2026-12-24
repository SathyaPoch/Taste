import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { RequestUser } from '../common/current-user';
import { assertUuid } from '../common/uuid';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { CreateMessageDto } from './dto/create-message.dto';

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  listConversations(actor: RequestUser) {
    return this.prisma.conversation.findMany({
      where: { participants: { some: { userId: actor.id } } },
      include: {
        participants: { where: { userId: { not: actor.id } }, include: { user: { select: { id: true, name: true, role: true } } } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async createConversation(dto: CreateConversationDto, actor: RequestUser) {
    assertUuid(dto.peerUserId, 'peerUserId');
    if (dto.peerUserId === actor.id) throw new BadRequestException('Cannot start a conversation with yourself');
    const peer = await this.prisma.user.findUnique({ where: { id: dto.peerUserId } });
    if (!peer) throw new NotFoundException('User not found');
    const existing = await this.prisma.conversation.findFirst({
      where: {
        participants: { every: { userId: { in: [actor.id, dto.peerUserId] } } },
        AND: [
          { participants: { some: { userId: actor.id } } },
          { participants: { some: { userId: dto.peerUserId } } },
        ],
      },
      include: { participants: { include: { user: { select: { id: true, name: true, role: true } } } } },
    });
    if (existing) return existing;
    return this.prisma.conversation.create({
      data: { participants: { create: [{ userId: actor.id }, { userId: dto.peerUserId }] } },
      include: { participants: { include: { user: { select: { id: true, name: true, role: true } } } } },
    });
  }

  private async assertMember(conversationId: string, actor: RequestUser) {
    assertUuid(conversationId, 'conversationId');
    const member = await this.prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId: actor.id } },
    });
    if (!member) throw new NotFoundException('Conversation not found');
  }

  async listMessages(conversationId: string, actor: RequestUser) {
    await this.assertMember(conversationId, actor);
    return this.prisma.message.findMany({
      where: { conversationId },
      include: { sender: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  async sendMessage(conversationId: string, dto: CreateMessageDto, actor: RequestUser) {
    await this.assertMember(conversationId, actor);
    const text = dto.text?.trim();
    if (!text && !dto.imageData) throw new BadRequestException('A message or image is required');
    if (dto.imageData && !/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(dto.imageData)) {
      throw new BadRequestException('imageData must be a base64 encoded PNG, JPEG, WEBP, or GIF');
    }
    const message = await this.prisma.message.create({
      data: { conversationId, senderId: actor.id, text: text || null, imageData: dto.imageData || null },
      include: { sender: { select: { id: true, name: true } } },
    });
    await this.prisma.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
    return message;
  }
}
