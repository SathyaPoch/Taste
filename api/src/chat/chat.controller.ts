import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/current-user';
import type { RequestUser } from '../common/current-user';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ChatService } from './chat.service';
import { ChatGateway } from './chat.gateway';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { CreateMessageDto } from './dto/create-message.dto';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chat: ChatService, private readonly gateway: ChatGateway) {}

  @Get('conversations') listConversations(@CurrentUser() actor: RequestUser) { return this.chat.listConversations(actor); }
  @Post('conversations') createConversation(@Body() dto: CreateConversationDto, @CurrentUser() actor: RequestUser) { return this.chat.createConversation(dto, actor); }
  @Get('conversations/:id/messages') listMessages(@Param('id') id: string, @CurrentUser() actor: RequestUser) { return this.chat.listMessages(id, actor); }
  @Post('conversations/:id/messages') async sendMessage(@Param('id') id: string, @Body() dto: CreateMessageDto, @CurrentUser() actor: RequestUser) {
    const message = await this.chat.sendMessage(id, dto, actor);
    this.gateway.broadcastMessage(message);
    return message;
  }
}
