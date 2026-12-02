import { api } from './api'
import { io, type Socket } from 'socket.io-client'

export interface ChatUser { id: string; name: string; role: string }
export interface ChatMessage {
  id: string
  conversationId: string
  senderId: string
  text: string | null
  imageData: string | null
  createdAt: string
}
export interface ChatConversation {
  id: string
  participants: Array<{ user: ChatUser }>
  messages: ChatMessage[]
}

export async function getConversations() {
  const { data } = await api.get<ChatConversation[]>('/chat/conversations')
  return data
}

export async function getMessages(conversationId: string) {
  const { data } = await api.get<ChatMessage[]>(`/chat/conversations/${conversationId}/messages`)
  return data
}

export async function sendChatMessage(conversationId: string, input: { text?: string; imageData?: string }) {
  const { data } = await api.post<ChatMessage>(`/chat/conversations/${conversationId}/messages`, input)
  return data
}

export function connectChatSocket(token: string): Socket {
  return io('/chat', {
    path: '/socket.io',
    auth: { token },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 500,
    reconnectionDelayMax: 5000,
  })
}

export function sendSocketMessage(socket: Socket, conversationId: string, message: { text?: string; imageData?: string }) {
  return new Promise<ChatMessage>((resolve, reject) => {
    socket.timeout(10000).emit('message:send', { conversationId, message }, (error: Error | null, response: ChatMessage | { message?: string }) => {
      if (error) return reject(new Error('Message delivery timed out. Reconnecting…'))
      if (!response || !('id' in response)) return reject(new Error(('message' in (response ?? {}) && response.message) || 'Could not send message'))
      resolve(response)
    })
  })
}
