import { api } from './api'

export interface BuyRequest {
  id: string
  listingId: string
  buyerId: string
  quantity: number | string
  offeredPricePerUnit: number | string
  deliveryDate?: string
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COMPLETED'
  buyer?: { id: string; name: string }
  listing?: { id: string; cropName: string; farmerId: string; location?: string }
  createdAt: string
}

export async function createBuyRequest(input: { listingId: string; quantity: number; offeredPricePerUnit: number }) {
  const { data } = await api.post<BuyRequest>('/buy-requests', input)
  return data
}

export async function listBuyRequests() {
  const { data } = await api.get<BuyRequest[]>('/buy-requests')
  return data
}

export async function updateBuyRequest(id: string, status: 'ACCEPTED' | 'REJECTED' | 'COMPLETED') {
  const { data } = await api.patch<BuyRequest>(`/buy-requests/${id}`, { status })
  return data
}
