<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faMagnifyingGlass, faSliders, faUser, faList, faMessage, faClockRotateLeft, faBookmark } from '@fortawesome/free-solid-svg-icons'
import { getProfileAvatar } from '../services/profileAvatar'
import { useCropsStore } from '../stores/crops'

const router = useRouter()
const cropStore = useCropsStore()
const avatarUrl = getProfileAvatar()
const signedInUser = JSON.parse(localStorage.getItem('taste-user') ?? '{}') as { role?: string }
function readSavedIds(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem('taste-saved-listings') ?? '[]')
    return Array.isArray(ids) ? ids.map(String) : []
  } catch {
    return []
  }
}
const savedIds = ref<string[]>(readSavedIds())
const savedListings = computed(() => cropStore.items.filter((item) => savedIds.value.includes(String(item.id))))
onMounted(() => cropStore.load())
function removeSaved(id: string) {
  savedIds.value = savedIds.value.filter((savedId) => savedId !== id)
  localStorage.setItem('taste-saved-listings', JSON.stringify(savedIds.value))
}
</script>

<template>
  <main class="saved-page">
    <header class="customer-header"><button type="button" class="customer-logo" aria-label="Back to browsing" @click="router.push('/browse')">Taste</button><label class="customer-search"><FontAwesomeIcon :icon="faMagnifyingGlass" aria-hidden="true" /><input placeholder="Search for your products" /></label><button v-if="signedInUser.role === 'farmer'" class="farmer-portal-link" @click="router.push('/farmer-portal')">Farmer Portal</button><button class="customer-icon" aria-label="Filters" @click="router.push('/browse')"><FontAwesomeIcon :icon="faSliders" /></button><button class="customer-profile" aria-label="User account" @click="router.push('/account')"><img v-if="avatarUrl" :src="avatarUrl" alt="Profile picture" /><FontAwesomeIcon v-else :icon="faUser" /></button></header>
    <div class="saved-layout"><aside class="saved-nav"><button aria-label="Listings" @click="router.push('/browse')"><FontAwesomeIcon :icon="faList" /></button><button aria-label="Messages" @click="router.push('/messages')"><FontAwesomeIcon :icon="faMessage" /></button><button aria-label="History" @click="router.push('/history')"><FontAwesomeIcon :icon="faClockRotateLeft" /></button><button class="active" aria-label="Saved listings"><FontAwesomeIcon :icon="faBookmark" /></button></aside>
      <section class="saved-content"><h1>Saved Product</h1><p v-if="cropStore.loading && savedListings.length === 0" class="empty-state">Loading your saved produce…</p><p v-else-if="savedListings.length === 0" class="empty-state">Your saved produce will appear here. Use the bookmark on a listing to save it.</p><div v-else class="saved-grid"><article v-for="item in savedListings" :key="item.id" class="saved-card"><img :src="item.image" :alt="item.name" /><div class="saved-title"><span>{{ item.name }}</span><span>${{ Number(item.price).toFixed(2) }}/{{ item.unit }}</span></div><div class="saved-meta"><span>Location : {{ item.location }}</span><span>Available : {{ item.quantity }} {{ item.unit }}</span></div><div class="saved-meta farmer"><span>{{ item.farmer }}</span><span>Status : In Stock</span></div><div class="saved-actions"><button class="saved-bookmark" aria-label="Remove saved listing" @click="removeSaved(item.id)"><FontAwesomeIcon :icon="faBookmark" /></button><button class="buy-button" @click="router.push('/crops/' + item.id)">View and Offer</button></div></article></div></section>
    </div>
  </main>
</template>

<style scoped>
.saved-page{min-height:100vh;background:#fff;color:#080808;font-family:Arial,sans-serif}.customer-header{height:110px;background:#35423c;display:flex;align-items:center;padding:0 24px;gap:5vw}.customer-logo{border:0;background:none;padding:0;cursor:pointer;font:38px 'DM Mono',monospace;color:#a4b7ad;letter-spacing:.08em;text-align:left}.customer-search{height:52px;max-width:655px;flex:1;background:#727875;border-radius:8px;display:flex;align-items:center;padding:0 20px;gap:12px;font-size:30px}.customer-search input{border:0;outline:0;background:transparent;width:100%;font-size:16px}.customer-icon,.customer-profile{margin-left:auto;background:none;border:0;font-size:42px;cursor:pointer}.customer-profile{font-size:38px;margin-left:3vw}.saved-layout{display:grid;grid-template-columns:58px 1fr}.saved-nav{border-right:1px solid #111;display:flex;flex-direction:column;align-items:center;gap:28px;padding-top:24px}.saved-nav button{border:0;background:none;font-size:35px;cursor:pointer}.saved-nav .active,.saved-bookmark{color:#278552}.saved-content{min-width:0}.saved-grid{display:grid;grid-template-columns:repeat(3,minmax(260px,1fr));gap:8px}.saved-content h1{font-size:24px;font-weight:400;margin:0;padding:15px 22px}.saved-card{border:1px solid #111;padding:28px 23px 24px;min-width:0}.saved-card>img{display:block;width:100%;height:clamp(210px,23vw,325px);object-fit:cover;border-radius:5px}.saved-title,.saved-meta{display:flex;justify-content:space-between;gap:8px}.saved-title{font-size:16px;margin:16px 0 10px}.saved-meta{font-size:11px;color:#555;margin-top:8px}.farmer{font:10px 'DM Mono',monospace;color:#111}.saved-actions{display:flex;align-items:center;justify-content:space-between;margin-top:40px}.saved-bookmark{border:0;background:none;font-size:32px;cursor:pointer}.buy-button{background:#5da47f;border:1px solid #111;border-radius:8px;color:white;padding:10px 24px;font-size:16px;cursor:pointer}.empty-state{margin:20px 24px;padding:30px;border:1px dashed #888;color:#555}@media(max-width:900px){.customer-header{height:82px;padding:0 16px;gap:18px}.customer-logo{font-size:28px}.customer-search{height:44px}.customer-icon,.customer-profile{font-size:32px}.saved-grid{grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}.saved-card{padding:16px}.saved-card>img{height:240px}}@media(max-width:560px){.customer-header{flex-wrap:wrap;height:auto;padding:14px;gap:12px}.customer-logo{font-size:24px}.customer-search{order:3;flex-basis:100%}.saved-layout{grid-template-columns:40px 1fr}.saved-grid{grid-template-columns:1fr}.saved-card>img{height:58vw;max-height:340px}.saved-actions{margin-top:20px}}
.customer-profile img{display:block;width:38px;height:38px;border-radius:50%;object-fit:cover}@media(max-width:900px){.customer-profile img{width:32px;height:32px}}.saved-layout{grid-template-columns:58px 1fr}.saved-nav{gap:36px;border-right:0}.saved-nav button{font-size:35px}.farmer-portal-link{border:0;background:none;color:#fff;text-decoration:underline;font:16px 'DM Mono',monospace;white-space:nowrap;cursor:pointer}@media(max-width:900px){.farmer-portal-link{font-size:13px}}</style>

<style scoped>
/* Keep the saved page aligned with Browse as the viewport changes. */
.customer-header{box-sizing:border-box;width:100%;gap:clamp(16px,5vw,70px)}
.customer-logo{flex:none}
.customer-search{min-width:0}
.saved-layout{min-width:0}
.saved-content{min-width:0;overflow:hidden}
.saved-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:11px}
.saved-card{box-sizing:border-box}
.saved-card>img{height:clamp(210px,23vw,325px)}
@media(max-width:850px){
  .customer-header{height:82px;padding:0 16px;gap:18px}
  .customer-logo{font-size:28px}
  .customer-search{height:44px}
  .customer-icon,.customer-profile{font-size:32px}
  .saved-grid{grid-template-columns:repeat(auto-fit,minmax(265px,1fr))}
  .saved-card{padding:14px}
  .saved-card>img{height:240px}
}
@media(max-width:560px){
  .customer-header{flex-wrap:wrap;height:auto;padding:14px;gap:12px}
  .customer-logo{font-size:24px}
  .customer-search{order:3;flex:1 0 100%;max-width:none}
  .saved-layout{grid-template-columns:35px minmax(0,1fr)}
  .saved-nav{gap:15px}
  .saved-nav button{font-size:27px}
  .saved-grid{grid-template-columns:minmax(0,1fr)}
  .saved-card>img{height:auto;aspect-ratio:1.8;max-height:340px}
  .saved-actions{margin-top:20px}
}
</style>
