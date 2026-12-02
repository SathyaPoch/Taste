import { api } from './api'

export interface ListingReview {
  id: string
  listingId: string
  reviewerId: string
  rating: number
  text: string
  imageData: string | null
  createdAt: string
  reviewer: { id: string; name: string; avatarData: string | null }
}

export async function getListingReviews(listingId: string): Promise<ListingReview[]> {
  const { data } = await api.get<ListingReview[]>(`/listings/${listingId}/reviews`)
  return data
}

export async function saveListingReview(listingId: string, input: { rating: number; text: string; imageData?: string }): Promise<ListingReview> {
  const { data } = await api.post<ListingReview>(`/listings/${listingId}/reviews`, input)
  return data
}
