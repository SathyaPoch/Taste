<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faMagnifyingGlass, faSliders, faUser, faList, faMessage, faClockRotateLeft, faBookmark } from '@fortawesome/free-solid-svg-icons'
import { getProfileAvatar } from '../services/profileAvatar'
import { useCropsStore } from '../stores/crops'
import { cropService } from '../services/crops'
import { listBuyRequests, updateBuyRequest } from '../services/buyRequests'

const router = useRouter()
const cropStore = useCropsStore()
const avatarUrl = getProfileAvatar()
const signedInUser = JSON.parse(localStorage.getItem('taste-user') ?? '{}') as { id?: string }
const listings = computed(() => cropStore.items.filter((listing) => listing.farmerId === signedInUser.id))
type FarmerRequest = { id: string; buyer: string; crop: string; weight: string; price: string; location: string; state: 'Pending' | 'Accepted' | 'Rejected' | 'Completed' }
const requests = ref<FarmerRequest[]>([])
const updatingRequestIds = ref<string[]>([])
const error = ref('')
const listingError = ref('')
const removingListingIds = ref<string[]>([])
onMounted(async () => {
  await cropStore.load()
  try {
    const data = await listBuyRequests()
    requests.value = data.map((request) => ({
      id: request.id,
      buyer: request.buyer?.name ?? 'Buyer',
      crop: request.listing?.cropName ?? 'Listing',
      weight: `${request.quantity} kg`,
      price: String(request.offeredPricePerUnit),
      location: request.listing?.location ?? '',
      state: request.status === 'ACCEPTED' ? 'Accepted' : request.status === 'REJECTED' ? 'Rejected' : request.status === 'COMPLETED' ? 'Completed' : 'Pending',
    }))
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Could not load buy requests.'
  }
})
const pendingCount = computed(() => requests.value.filter((request) => request.state === 'Pending').length)
const rejectedCount = computed(() => requests.value.filter((request) => request.state === 'Rejected').length)
const completedCount = computed(() => requests.value.filter((request) => request.state === 'Completed').length)
async function updateRequest(id: string, state: 'Accepted' | 'Rejected' | 'Completed') {
  const request = requests.value.find((item) => item.id === id)
  if (request && !updatingRequestIds.value.includes(id)) {
    updatingRequestIds.value = [...updatingRequestIds.value, id]
    try {
      await updateBuyRequest(id, state.toUpperCase() as 'ACCEPTED' | 'REJECTED' | 'COMPLETED')
      request.state = state
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : 'Could not update the request.'
    } finally {
      updatingRequestIds.value = updatingRequestIds.value.filter((requestId) => requestId !== id)
    }
  }
}
async function removeListing(listing: (typeof listings.value)[number]) {
  if (removingListingIds.value.includes(listing.id)) return
  const confirmed = window.confirm(`Remove ${listing.name} from your active listings? It will no longer appear in Browse.`)
  if (!confirmed) return
  listingError.value = ''
  removingListingIds.value = [...removingListingIds.value, listing.id]
  try {
    await cropService.update(listing.id, { status: 'CLOSED' })
    cropStore.items = cropStore.items.filter((item) => item.id !== listing.id)
  } catch (cause) {
    listingError.value = cause instanceof Error ? cause.message : 'Could not remove this listing.'
  } finally {
    removingListingIds.value = removingListingIds.value.filter((id) => id !== listing.id)
  }
}
</script>

<template>
  <main class="farmer-portal-page">
    <header class="portal-header"><button class="portal-logo" @click="router.push('/browse')">Taste</button><label class="portal-search"><FontAwesomeIcon :icon="faMagnifyingGlass" /><input placeholder="Search for your products" /></label><button class="portal-header-link" @click="router.push('/farmer-portal')">Farmer Portal</button><button class="portal-header-icon" aria-label="Filters" @click="router.push('/browse')"><FontAwesomeIcon :icon="faSliders" /></button><button class="portal-profile" aria-label="User account" @click="router.push('/account')"><img v-if="avatarUrl" :src="avatarUrl" alt="Profile picture" /><FontAwesomeIcon v-else :icon="faUser" /></button></header>
    <div class="portal-layout"><aside class="portal-sidebar" aria-label="Browse navigation"><button aria-label="Listings" @click="router.push('/browse')"><FontAwesomeIcon :icon="faList" /></button><button aria-label="Messages" @click="router.push('/messages')"><FontAwesomeIcon :icon="faMessage" /></button><button aria-label="History" @click="router.push('/history')"><FontAwesomeIcon :icon="faClockRotateLeft" /></button><button aria-label="Saved listings" @click="router.push('/saved')"><FontAwesomeIcon :icon="faBookmark" /></button></aside>
      <section class="portal-content"><div class="portal-title"><h1>My Active Listings</h1><button @click="router.push('/submit')">+ Add New Listing</button></div>
        <div class="portal-stats"><article class="active-stat"><h2>Active Listings</h2><strong>{{ listings.length }}</strong></article><article class="pending-stat"><h2>Pending Requests</h2><strong>{{ pendingCount }}</strong></article><article class="rejected-stat"><h2>Rejected Orders</h2><strong>{{ rejectedCount }}</strong></article><article class="completed-stat"><h2>Completed Orders</h2><strong>{{ completedCount }}</strong></article></div>
        <p v-if="listingError" class="listing-error" role="alert">{{ listingError }}</p><div class="portal-listings"><article v-for="listing in listings" :key="listing.id" class="portal-listing"><img :src="listing.image" :alt="listing.name" /><div class="portal-listing-title"><span>{{ listing.name }}</span><span>${{ Number(listing.price ?? 3).toFixed(2) }}/KG</span></div><div class="portal-listing-meta"><span>Location : {{ listing.location ?? 'Phnom Penh · Cambodia' }}</span><span>Available : {{ listing.quantity ?? 20 }} KG</span></div><div class="portal-listing-meta"><span>John (Farmer) | ID : 22ddd1kd</span><span>Status : In Stock</span></div><div class="portal-listing-actions"><FontAwesomeIcon :icon="faBookmark" /><div class="listing-action-buttons"><button @click="router.push('/crops/' + listing.id)">View and Offer</button><button class="remove-listing" :disabled="removingListingIds.includes(listing.id)" @click="removeListing(listing)">{{ removingListingIds.includes(listing.id) ? 'Removing…' : 'Remove' }}</button></div></div></article></div>
        <section class="buy-requests"><h2>Buy Requests</h2><p v-if="error" role="alert">{{ error }}</p><article v-for="request in requests" :key="request.id" class="buy-request"><div class="buyer"><FontAwesomeIcon :icon="faUser" /><span><strong>{{ request.buyer }}</strong><small>{{ request.location }}</small></span></div><div class="request-details"><span><strong>Crop Type</strong>{{ request.crop }}</span><span><strong>Weight</strong>{{ request.weight }}</span><span><strong>Requesting discount</strong>{{ request.price }}</span><span><strong>Location</strong>{{ request.location }}</span></div><div class="request-actions" v-if="request.state === 'Pending'"><button class="reject" :disabled="updatingRequestIds.includes(request.id)" @click="updateRequest(request.id, 'Rejected')">Reject</button><button class="accept" :disabled="updatingRequestIds.includes(request.id)" @click="updateRequest(request.id, 'Accepted')">Accept</button></div><label v-else-if="request.state === 'Accepted'" class="complete-request"><input type="checkbox" :disabled="updatingRequestIds.includes(request.id)" @change="updateRequest(request.id, 'Completed')" /><span>{{ updatingRequestIds.includes(request.id) ? 'Saving…' : 'Mark as Completed' }}</span></label><strong v-else class="request-result">{{ request.state }}</strong></article></section>
      </section>
    </div>
  </main>
</template>

<style scoped>
.farmer-portal-page{min-height:100vh;background:#fff;color:#080808;font-family:Arial,sans-serif}.portal-header{height:110px;background:#35423c;display:flex;align-items:center;padding:0 24px;gap:4vw}.portal-logo{font:38px 'DM Mono',monospace;color:#a4b7ad;letter-spacing:.08em;border:0;background:none;cursor:pointer}.portal-search{height:52px;max-width:655px;flex:1;background:#727875;border-radius:8px;display:flex;align-items:center;padding:0 20px;gap:12px;font-size:20px}.portal-search input{border:0;outline:0;background:transparent;width:100%;font-size:16px}.portal-header-link{border:0;background:none;color:#fff;text-decoration:underline;font:16px 'DM Mono',monospace;white-space:nowrap;cursor:pointer}.portal-header-icon,.portal-profile{border:0;background:none;color:#050706;font-size:35px;cursor:pointer}.portal-profile{margin-left:2vw}.portal-profile img{width:38px;height:38px;display:block;border-radius:50%;object-fit:cover}.portal-layout{display:grid;grid-template-columns:58px 1fr;min-height:calc(100vh - 110px)}.portal-sidebar{display:flex;flex-direction:column;align-items:center;gap:36px;padding-top:24px}.portal-sidebar button{border:0;background:none;font-size:35px;cursor:pointer}.portal-content{padding:32px 4vw 60px 24px;min-width:0}.portal-title{display:flex;justify-content:space-between;align-items:center;margin-bottom:28px}.portal-title h1,.buy-requests h2{font:bold 32px 'DM Mono',monospace;margin:0}.portal-title>button{border:0;background:none;font-size:20px;cursor:pointer}.portal-stats{display:grid;grid-template-columns:390px 390px;gap:42px;margin-bottom:18px}.portal-stats article{height:135px;border:1px solid #111;border-radius:7px;padding:14px 20px;background:#e8f4ee}.portal-stats article+article{background:#cbbfc5}.portal-stats h2{font:bold 18px 'DM Mono',monospace;color:#28764e;margin:0}.portal-stats article+article h2{color:#66535f}.portal-stats strong{display:block;text-align:center;font-size:68px;line-height:1.1}.portal-listings{display:grid;grid-template-columns:repeat(2,minmax(280px,445px));gap:58px;margin:0 0 64px}.portal-listing{border:1px solid #111;padding:20px 22px 26px;min-width:0}.portal-listing>img{width:100%;height:clamp(230px,24vw,330px);object-fit:cover;border-radius:5px}.portal-listing-title,.portal-listing-meta{display:flex;justify-content:space-between;gap:8px}.portal-listing-title{font-size:16px;margin:16px 0 10px}.portal-listing-meta{font-size:11px;color:#555;margin-top:8px}.portal-listing-actions{display:flex;align-items:center;justify-content:space-between;margin-top:28px}.portal-listing-actions>svg{font-size:30px}.portal-listing-actions button{border:1px solid #111;border-radius:7px;background:#5da47f;color:white;padding:12px 18px;cursor:pointer}.buy-requests{max-width:950px;border:1px solid #111;border-radius:8px;padding:18px 22px;min-height:300px}.buy-requests h2{margin-bottom:16px}.buy-request{position:relative;background:#e8f4ee;border:1px solid #111;border-radius:7px;padding:12px 18px;margin-bottom:12px}.buyer{display:flex;align-items:center;gap:8px}.buyer>svg{font-size:32px}.buyer strong,.buyer small{display:block}.buyer small{font:11px Georgia,serif;color:#555;margin-top:3px}.request-details{display:flex;gap:24px;margin-top:14px;font:12px Georgia,serif}.request-details span{display:grid;gap:5px}.request-details strong,.request-note strong{color:#3f36ff;font: bold 13px 'DM Mono',monospace}.request-note{display:inline-block;margin:14px 0 0;font:13px Georgia,serif}.request-note strong{margin-right:8px}.request-actions{position:absolute;right:18px;top:38px;display:flex;gap:40px}.request-actions button{border:1px solid #111;border-radius:7px;color:#fff;padding:10px 22px;cursor:pointer}.request-actions .reject{background:#e95d63}.request-actions .accept{background:#5da47f}.request-result{position:absolute;right:28px;top:48px}.portal-profile{margin-left:2vw}
@media(max-width:1000px){.portal-header{gap:18px;padding:0 16px}.portal-stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.portal-listings{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.portal-content{padding-right:18px}.request-details{flex-wrap:wrap}.portal-title h1,.buy-requests h2{font-size:25px}}
@media(max-width:650px){.portal-header{height:auto;min-height:78px;flex-wrap:wrap;padding:12px}.portal-logo{font-size:27px}.portal-search{order:4;flex-basis:100%;height:44px}.portal-header-link{margin-left:auto;font-size:13px}.portal-layout{grid-template-columns:48px 1fr}.portal-sidebar{gap:24px}.portal-sidebar button{font-size:29px}.portal-content{padding:24px 12px}.portal-title{align-items:flex-start;gap:12px;flex-wrap:wrap}.portal-title h1,.buy-requests h2{font-size:21px}.portal-title>button{font-size:15px}.portal-stats{grid-template-columns:1fr}.portal-stats article{height:110px}.portal-listings{grid-template-columns:1fr;margin-bottom:32px}.portal-listing{padding:14px}.portal-listing>img{height:58vw;max-height:320px}.buy-requests{padding:14px}.request-actions{position:static;margin-top:12px;justify-content:flex-end;gap:12px}.request-details{gap:12px}.request-note{display:block}}
.portal-stats{grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(14px,4.5vw,66px);max-width:1157px}.portal-stats article{min-width:0;padding:14px 16px}.portal-stats .pending-stat{background:#cbbfc5}.portal-stats .rejected-stat{background:#df7777}.portal-stats .completed-stat{background:#82958b}.portal-stats h2{font-size:clamp(11px,1.1vw,16px);white-space:nowrap}.portal-stats .pending-stat h2{color:#66535f}.portal-stats .rejected-stat h2{color:#111}.portal-stats .completed-stat h2{color:#28764e}.complete-request{position:absolute;right:110px;bottom:16px;display:flex;align-items:center;gap:10px;font:bold 16px 'DM Mono',monospace}.complete-request input{width:24px;height:24px;accent-color:#5da47f}@media(max-width:1000px){.portal-stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}}@media(max-width:650px){.portal-stats{grid-template-columns:1fr}.complete-request{position:static;margin-top:14px;justify-content:flex-end}}
</style>

<style scoped>
.listing-error{color:#b4232d;margin:0 0 16px}
.listing-action-buttons{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}
.portal-listing-actions button{padding:10px 13px}
.portal-listing-actions .remove-listing{background:#fff;color:#b4232d}
.portal-listing-actions button:disabled{cursor:wait;opacity:.65}
</style>
