import {
  ConnectedSocket,
  MessageBody,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Namespace, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';
import { ChatService } from './chat.service';
import { CreateMessageDto } from './dto/create-message.dto';

type SocketUser = { id: string; role: string };
type AuthenticatedSocket = Socket & { data: { user: SocketUser } };

@WebSocketGateway({
  namespace: '/chat',
  cors: { origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173' },
  maxHttpBufferSize: 8 * 1024 * 1024,
})
export class ChatGateway implements OnGatewayInit {
  @WebSocketServer() server!: Namespace;

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    private readonly chat: ChatService,
  ) {}

  afterInit(server: Namespace) {
    server.use(async (socket, next) => {
      try {
        const authToken = socket.handshake.auth?.token;
        const authHeader = socket.handshake.headers.authorization;
        const token = authToken ?? (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined);
        if (!token) return next(new Error('Unauthorized'));
        const payload = await this.jwt.verifyAsync<{ sub: string }>(token);
        const user = await this.prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, role: true } });
        if (!user) return next(new Error('Unauthorized'));
        socket.data.user = user;
        next();
      } catch {
        next(new Error('Unauthorized'));
      }
    });
  }

  broadcastMessage(message: { conversationId: string }) {
    this.server.to(`conversation:${message.conversationId}`).emit('message:new', message);
  }

  @SubscribeMessage('conversation:join')
  async joinConversation(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: { conversationId: string },
  ) {
    const conversationId = payload?.conversationId;
    const participant = await this.prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId: socket.data.user.id } },
    });
    if (!participant) throw new WsException('Conversation not found');
    await socket.join(`conversation:${conversationId}`);
    return { conversationId };
  }

  @SubscribeMessage('conversation:leave')
  async leaveConversation(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: { conversationId: string },
  ) {
    await socket.leave(`conversation:${payload.conversationId}`);
    return { conversationId: payload.conversationId };
  }

  @SubscribeMessage('message:send')
  async sendMessage(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: { conversationId: string; message: CreateMessageDto },
  ) {
    try {
      const message = await this.chat.sendMessage(payload.conversationId, payload.message, socket.data.user);
      this.broadcastMessage(message);
      return message;
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Could not send message';
      socket.emit('chat:error', { message: reason });
      throw new WsException(reason);
    }
  }
}
