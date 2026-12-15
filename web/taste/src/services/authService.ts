import { api } from './api'
import { useAuthStore, type AuthUser } from '@/stores/auth'

export type User = AuthUser

interface AuthResponse {
  accessToken: string
  user: User
}

export function normalizeCambodianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  return `+855${digits.startsWith('855') ? digits.slice(3) : digits}`
}

async function saveAuth(response: AuthResponse): Promise<User> {
  useAuthStore().setSession(response.accessToken, response.user)
  return response.user
}

export async function loginWithPhone(phone: string, password: string): Promise<User> {
  const { data } = await api.post<AuthResponse>('/auth/login', { phone, password })
  return saveAuth(data)
}

export async function signUpWithPhone(name: string, phone: string, password: string, role: 'FARMER' | 'BUYER'): Promise<User> {
  const { data } = await api.post<AuthResponse>('/auth/signup', { name, phone, password, role })
  return saveAuth(data)
}

export function logout() {
  useAuthStore().clearSession()
}
