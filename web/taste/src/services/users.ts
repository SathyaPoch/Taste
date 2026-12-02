import { api } from './api'

export interface AppUser {
  id: string
  name: string
  phone: string
  role: 'FARMER' | 'BUYER' | 'ADMIN'
  createdAt: string
  email?: string | null
  location?: string | null
  bio?: string | null
  businessName?: string | null
  avatarData?: string | null
}

export type UpdateProfile = Pick<AppUser, 'name'> & Partial<Pick<AppUser, 'phone' | 'email' | 'location' | 'bio' | 'businessName' | 'avatarData'>>

export async function getUsers(): Promise<AppUser[]> {
  const { data } = await api.get<AppUser[]>('/users')
  return data
}

export async function getUser(id: string): Promise<AppUser> {
  const { data } = await api.get<AppUser>(`/users/${id}`)
  return data
}

export async function updateUser(id: string, profile: UpdateProfile): Promise<AppUser> {
  const { data } = await api.patch<AppUser>(`/users/${id}`, profile)
  return data
}

export async function revokeFarmerPrivileges(id: string): Promise<AppUser> {
  const { data } = await api.patch<AppUser>(`/users/${id}/revoke-farmer`)
  return data
}
