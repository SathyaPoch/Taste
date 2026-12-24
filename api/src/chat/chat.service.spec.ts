import { NotFoundException } from '@nestjs/common';
import { asPrismaService, createPrismaMock } from '../testing/prisma-mock';
import { ChatService } from './chat.service';

describe('ChatService', () => {
  it('hides a conversation from nonmembers without loading its messages', async () => {
    const prisma = createPrismaMock();
    const service = new ChatService(asPrismaService(prisma));
    const conversationId = '47cb4821-d0b9-4612-8650-7c8e9cccb41f';
    prisma.conversationParticipant.findUnique.mockResolvedValue(null);

    await expect(service.listMessages(conversationId, { id: 'buyer-1', role: 'BUYER' }))
      .rejects.toThrow(NotFoundException);
    expect(prisma.conversationParticipant.findUnique).toHaveBeenCalledWith({
      where: { conversationId_userId: { conversationId, userId: 'buyer-1' } },
    });
    expect(prisma.message.findMany).not.toHaveBeenCalled();
  });
});
