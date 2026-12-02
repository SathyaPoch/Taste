import { api } from './api'

export interface User {
  id: string
  phone: string
  name: string
  role: 'FARMER' | 'BUYER' | 'ADMIN'
}

interface AuthResponse {
  accessToken: string
  user: User
}

export function normalizeCambodianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  return `+855${digits.startsWith('855') ? digits.slice(3) : digits}`
}

async function saveAuth(response: AuthResponse): Promise<User> {
  localStorage.setItem('taste-access-token', response.accessToken)
  localStorage.setItem('taste-user', JSON.stringify(response.user))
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
  localStorage.removeItem('taste-access-token')
  localStorage.removeItem('taste-user')
}
