import { api } from './api'

export interface FarmerVerification {
  id: string
  userId: string
  firstName: string
  lastName: string
  email?: string | null
  businessName: string
  farmLocation: string
  documents: Array<FarmerVerificationDocument | string>
  comments?: string | null
  status: 'PENDING' | 'APPROVED' | 'FLAGGED' | 'REVOKED'
  submittedAt: string
  user?: { id: string; name: string; phone: string }
}

export interface FarmerVerificationDocument {
  name: string
  mimeType: string
  dataUrl: string
}

export async function getFarmerVerifications() {
  const { data } = await api.get<FarmerVerification[]>('/farmer-verifications')
  return data
}

export async function submitFarmerVerification(input: Pick<FarmerVerification, 'firstName' | 'lastName' | 'businessName' | 'farmLocation'> & Partial<Pick<FarmerVerification, 'email' | 'comments'>> & { documents: FarmerVerificationDocument[] }) {
  const { data } = await api.post<FarmerVerification>('/farmer-verifications', input)
  return data
}

export async function updateFarmerVerification(id: string, status: Exclude<FarmerVerification['status'], 'REVOKED'>) {
  const { data } = await api.patch<FarmerVerification>(`/farmer-verifications/${id}`, { status })
  return data
}
