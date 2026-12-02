import { api } from './api'

export interface Crop {
  id: string
  name: string
  price: number
  unit: string
  location: string
  quantity: number
  farmer: string
  farmerId?: string
  availableAt?: string
  image: string
  description: string
  farmerProfile?: { id: string; name: string; location: string | null; bio: string | null; businessName: string | null; avatarData: string | null; createdAt: string }
}

interface ApiListing {
  id: string
  cropName: string
  quantity: number | string
  unit: string
  pricePerUnit: number | string
  location: string
  farmerId: string
  availableAt: string
  imageData?: string | null
  farmer?: { id: string; name: string; location: string | null; bio: string | null; businessName: string | null; avatarData: string | null; createdAt: string }
}

function toCrop(listing: ApiListing): Crop {
  const farmer = listing.farmer?.name ?? 'Local farmer'
  const imageByCrop: Record<string, string> = {
    mango: '/images/mango.jpg',
    avocado: '/images/avocado.jpg',
    kiwi: '/images/kiwi.jpg',
  }
  return {
    id: listing.id,
    name: listing.cropName,
    price: Number(listing.pricePerUnit),
    unit: listing.unit,
    location: listing.location,
    quantity: Number(listing.quantity),
    farmer,
    farmerProfile: listing.farmer,
    farmerId: listing.farmerId,
    availableAt: listing.availableAt,
    image: listing.imageData || imageByCrop[listing.cropName.trim().toLowerCase()] || '/images/fruit-plate.jpg',
    description: `${listing.cropName} grown by ${farmer} in ${listing.location}.`,
  }
}

export const cropService = {
  async list(): Promise<Crop[]> {
    const { data } = await api.get<ApiListing[]>('/listings')
    return data.map(toCrop)
  },
  async get(id: string): Promise<Crop | undefined> {
    try {
      const { data } = await api.get<ApiListing>(`/listings/${id}`)
      return toCrop(data)
    } catch (cause) {
      if (cause instanceof Error && cause.message === 'Listing not found') return undefined
      throw cause
    }
  },
  async submit(input: { name: string; price: number; quantity: number; location: string; unit: string; availableAt: string; imageData: string }): Promise<Crop> {
    const { data } = await api.post<ApiListing>('/listings', {
      cropName: input.name,
      quantity: input.quantity,
      unit: input.unit,
      pricePerUnit: input.price,
      location: input.location,
      availableAt: input.availableAt,
      imageData: input.imageData,
    })
    return toCrop(data)
  },
  async update(id: string, input: { status?: 'ACTIVE' | 'CLOSED' }): Promise<Crop> {
    const { data } = await api.patch<ApiListing & { status?: string }>(`/listings/${id}`, input)
    return toCrop(data)
  },
}
