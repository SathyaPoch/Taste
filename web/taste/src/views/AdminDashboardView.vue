<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { logout as clearAuth } from '../services/authService'
import { getUsers, revokeFarmerPrivileges, type AppUser } from '../services/users'
import { getFarmerVerifications, updateFarmerVerification, type FarmerVerification, type FarmerVerificationDocument } from '../services/farmerVerifications'

const router = useRouter()
const search = ref('')
const user = JSON.parse(localStorage.getItem('taste-user') ?? '{}') as { name?: string }
const requests = ref<FarmerVerification[]>([])
const documentsToReview = ref<FarmerVerificationDocument[]>([])
const legacyDocumentNames = ref<string[]>([])
const documentReviewOpen = ref(false)
const updatingIds = ref<string[]>([])
const users = ref<AppUser[]>([])
const usersError = ref('')
onMounted(async () => {
  const [usersResult, requestsResult] = await Promise.allSettled([getUsers(), getFarmerVerifications()])
  if (usersResult.status === 'fulfilled') users.value = usersResult.value
  else usersError.value = usersResult.reason instanceof Error ? usersResult.reason.message : 'Could not load users.'
  if (requestsResult.status === 'fulfilled') requests.value = requestsResult.value
  else usersError.value = requestsResult.reason instanceof Error ? requestsResult.reason.message : 'Could not load farmer verification requests.'
})
const customerCount = computed(() => users.value.filter((item) => item.role === 'BUYER').length)
const farmerCount = computed(() => users.value.filter((item) => item.role === 'FARMER').length)
const pendingCount = computed(() => requests.value.filter((request) => request.status === 'PENDING').length)
const approvedCount = computed(() => requests.value.filter((request) => request.status === 'APPROVED').length)
const flaggedCount = computed(() => requests.value.filter((request) => request.status === 'FLAGGED').length)
const matchesSearch = (record: unknown) => !search.value || JSON.stringify(record ?? {}).toLowerCase().includes(search.value.toLowerCase())
const visibleRequests = computed(() => requests.value.filter((request) => request.status !== 'APPROVED' && request.status !== 'REVOKED').filter(matchesSearch))
async function setRequestStatus(request: FarmerVerification, status: Exclude<FarmerVerification['status'], 'REVOKED'>) {
  if (updatingIds.value.includes(request.id)) return
  updatingIds.value = [...updatingIds.value, request.id]
  usersError.value = ''
  try {
    const updated = await updateFarmerVerification(request.id, status)
    request.status = updated.status
  } catch (cause) {
    usersError.value = cause instanceof Error ? cause.message : 'Could not update this verification request.'
  } finally {
    updatingIds.value = updatingIds.value.filter((id) => id !== request.id)
  }
}
async function approveAll() {
  for (const request of requests.value.filter((item) => item.status === 'PENDING')) {
    await setRequestStatus(request, 'APPROVED')
  }
}
function toggleApproval(request: FarmerVerification, event: Event) {
  const approved = (event.target as HTMLInputElement).checked
  void approveRequest(request, approved)
}
function approveRequest(request: FarmerVerification, approved = true) {
  void setRequestStatus(request, approved ? 'APPROVED' : 'PENDING')
}
async function revokeFarmer(user: AppUser) {
  if (updatingIds.value.includes(user.id)) return
  updatingIds.value = [...updatingIds.value, user.id]
  usersError.value = ''
  try {
    const updated = await revokeFarmerPrivileges(user.id)
    const index = users.value.findIndex((item) => item.id === user.id)
    if (index !== -1) users.value[index] = updated
    const verification = requests.value.find((item) => item.userId === user.id)
    if (verification?.status === 'APPROVED') verification.status = 'REVOKED'
  } catch (cause) {
    usersError.value = cause instanceof Error ? cause.message : 'Could not revoke farmer privileges.'
  } finally {
    updatingIds.value = updatingIds.value.filter((id) => id !== user.id)
  }
}
function reviewDocs(request: FarmerVerification) {
  documentsToReview.value = request.documents.filter((item): item is FarmerVerificationDocument => typeof item !== 'string')
  legacyDocumentNames.value = request.documents.filter((item): item is string => typeof item === 'string')
  documentReviewOpen.value = true
}
function closeDocumentReview() { documentReviewOpen.value = false; documentsToReview.value = []; legacyDocumentNames.value = [] }
function logout() { clearAuth(); router.push('/login') }
</script>

<template>
  <main class="admin-page">
    <header class="admin-header"><button class="admin-logo" @click="router.push('/admin')">Taste</button><button class="admin-profile" @click="logout">Log Out</button></header>
    <section class="admin-content"><h1>Welcome, {{ user.name || 'Admin' }}</h1>
      <div class="stat-grid"><article class="stat users"><h2>Total Users</h2><div class="user-total"><strong>{{ users.length }}</strong><span>{{ customerCount }} buyers<br />{{ farmerCount }} farmers</span></div></article><article class="stat pending"><h2>Pending Requests</h2><strong>{{ pendingCount }}</strong></article><article class="stat approved"><h2>Approved Requests</h2><strong>{{ approvedCount }}</strong></article><article class="stat flagged"><h2>Flagged</h2><strong>{{ flaggedCount }}</strong></article></div>
      <div class="toolbar"><label class="user-search"><span aria-hidden="true">⌕</span><input v-model="search" placeholder="Search for users" /></label><button v-if="pendingCount" class="review-button" :disabled="updatingIds.length > 0" @click="approveAll">Approve All</button></div>
      <p v-if="usersError" class="empty-state" role="alert">{{ usersError }}</p>
      <article v-for="item in users.filter(matchesSearch)" :key="item.id" class="user-row"><span class="avatar"></span><div><strong>{{ item.name }}</strong><small>{{ item.role }}</small><small>{{ item.phone }}</small><button v-if="item.role === 'FARMER'" class="revoke-farmer-button" :disabled="updatingIds.includes(item.id)" @click="revokeFarmer(item)">{{ updatingIds.includes(item.id) ? 'Updating…' : 'Revoke Farmer Privileges' }}</button></div><span class="user-id-label">ID<br /><br />{{ item.id }}</span></article>
      <article v-for="request in visibleRequests" :key="request.id" class="user-row farmer-row"><span class="avatar"></span><div class="farmer-identity"><strong>{{ request.user?.name || `${request.firstName} ${request.lastName}` }}</strong><small>{{ request.farmLocation }}</small><small>{{ request.user?.phone || request.email || 'Contact details unavailable' }}</small></div><div class="farmer-field id-field"><span>ID</span><strong>{{ request.userId }}</strong></div><div class="farmer-field business-field"><span>Business name</span><strong>{{ request.businessName }}</strong></div><div class="farmer-field farm-field"><span>Farm Location</span><strong>{{ request.farmLocation }}</strong></div><div class="farmer-field status-field"><span>Status</span><strong class="request-status" :class="{ 'request-flagged': request.status === 'FLAGGED' }">{{ request.status === 'PENDING' ? 'Pending' : request.status === 'APPROVED' ? 'Approved' : 'Flagged' }}</strong></div><div class="row-actions"><label><input type="checkbox" :checked="request.status === 'APPROVED'" :disabled="updatingIds.includes(request.id) || request.status === 'FLAGGED'" @change="toggleApproval(request, $event)" /> Approve</label><button v-if="request.status === 'PENDING'" class="approve-request-button" :disabled="updatingIds.includes(request.id)" @click="approveRequest(request)">Approve</button><button class="review-button" :disabled="updatingIds.includes(request.id)" @click="reviewDocs(request)">Review Docs</button></div><button class="flag-button request-flag-button" :class="{ flagged: request.status === 'FLAGGED' }" :disabled="updatingIds.includes(request.id)" @click="setRequestStatus(request, request.status === 'FLAGGED' ? 'PENDING' : 'FLAGGED')">{{ request.status === 'FLAGGED' ? 'Unflag User' : 'Flag as Sus' }}</button></article>
      <p v-if="!visibleRequests.length" class="empty-state">No pending or flagged farmer verification requests.</p>
    </section>
    <div v-if="documentReviewOpen" class="document-modal-backdrop" role="presentation" @click.self="closeDocumentReview">
      <section class="document-modal" role="dialog" aria-modal="true" aria-labelledby="document-modal-title">
        <header><h2 id="document-modal-title">Farmer verification documents</h2><button aria-label="Close document preview" @click="closeDocumentReview">×</button></header>
        <p v-if="legacyDocumentNames.length" class="legacy-document-note">These files were submitted before document storage was enabled, so only their filenames are available: {{ legacyDocumentNames.join(', ') }}</p>
        <p v-if="!documentsToReview.length && !legacyDocumentNames.length" class="empty-state">No documents were attached to this request.</p>
        <article v-for="document in documentsToReview" :key="document.name" class="document-preview">
          <div class="document-preview-title"><strong>{{ document.name }}</strong><a :href="document.dataUrl" :download="document.name">Download</a></div>
          <img v-if="document.mimeType.startsWith('image/')" :src="document.dataUrl" :alt="document.name" />
          <iframe v-else :src="document.dataUrl" :title="document.name" />
        </article>
      </section>
    </div>
  </main>
</template>

<style scoped>
.admin-page{min-height:100vh;background:#fff;font-family:Arial,sans-serif;color:#080808}.admin-header{height:110px;background:#35423c;display:flex;align-items:center;justify-content:space-between;padding:0 26px}.admin-logo{font:38px 'DM Mono',monospace;color:#a4b7ad;letter-spacing:.08em;border:0;background:none;cursor:pointer}.admin-profile{width:48px;height:48px;margin-right:48px;border:0;background:none;position:relative;cursor:pointer}.admin-profile:before{content:'';position:absolute;left:14px;top:2px;width:22px;height:22px;background:#050706;border-radius:50%}.admin-profile:after{content:'';position:absolute;left:3px;bottom:0;width:44px;height:17px;background:#050706;border-radius:24px 24px 5px 5px}.admin-content{min-height:calc(100vh - 110px);background:#fff;padding:18px 4vw}.admin-content>h1{font-size:32px;margin:0 0 44px}.stat-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4.4vw;margin:0 0 36px}.stat{height:158px;border-radius:12px;padding:18px 22px;min-width:0}.stat h2{font-size:30px;margin:0;white-space:nowrap}.stat strong{display:block;font-size:70px;margin-top:10px}.users{background:#e8f4ee}.users .user-total{display:flex;align-items:center;gap:28px}.users .user-total strong{font-size:52px;margin:8px 0 0}.users .user-total span{color:#28764e;font-size:14px;line-height:1.7}.pending{background:#b29faa;text-align:center}.approved{background:#56645e;text-align:center}.flagged{background:#e9d34f;text-align:center}.pending strong,.approved strong,.flagged strong{color:#fff}.toolbar{display:flex;align-items:center;gap:20px;margin:0 0 28px}.user-search{display:flex;align-items:center;gap:12px;width:min(655px,55%);height:52px;background:#eee;border-radius:8px;padding:0 18px;font-size:24px}.user-search input{border:0;outline:0;background:none;width:100%;font-size:16px}.toolbar .secondary-button{margin-left:auto}.secondary-button,.review-button{border:0;border-radius:10px;padding:12px 22px;background:#c5ceca;font:12px 'DM Mono',monospace;cursor:pointer;white-space:nowrap}.toolbar .review-button,.review-button{background:#5da47f;color:#fff}.user-row{min-height:115px;background:#efeded;margin:0 0 28px;padding:14px 18px;display:grid;grid-template-columns:42px minmax(180px,1fr) minmax(90px,.35fr);align-items:start;gap:14px;font:13px 'DM Mono',monospace;position:relative}.user-row .avatar{width:28px;height:28px;border-radius:50%;background:#000;position:relative;margin:0 0 16px 4px}.avatar:after{content:'';position:absolute;top:27px;left:-9px;width:48px;height:19px;border-radius:25px 25px 5px 5px;background:#000}.user-row strong,.user-row small{display:block}.user-row small{margin-top:4px;color:#555}.user-row code{font:inherit}.farmer-row{grid-template-columns:42px minmax(170px,1.4fr) minmax(90px,.5fr) minmax(150px,.8fr) minmax(190px,1fr) minmax(100px,.6fr) minmax(190px,.9fr);align-items:start}.farmer-row>span:not(.avatar){overflow-wrap:anywhere}.row-actions{grid-column:7;grid-row:1;display:flex;flex-direction:column;gap:22px;align-items:center}.row-actions label{white-space:nowrap}.row-actions input{width:17px;height:17px;vertical-align:middle}.review-button{padding:11px 20px}.flag-button{border:0;background:none;color:#b99e00;text-decoration:underline;cursor:pointer;font:inherit}.flag-button.flagged,.request-flagged{color:#c43d20}.request-status{color:#e76d27}.empty-state{background:#eee;padding:24px}.demo-note{color:#777;font-size:12px}@media(max-width:1050px){.stat-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}.farmer-row{grid-template-columns:38px 1fr 90px}.farmer-row>span:not(.avatar){grid-column:2}.row-actions{grid-column:3;grid-row:1/6;align-items:flex-start}.toolbar{flex-wrap:wrap}.user-search{width:100%;max-width:100%}.toolbar .secondary-button{margin-left:auto}}@media(max-width:560px){.admin-header{height:78px}.admin-content{padding:20px 14px}.admin-content>h1{font-size:25px;margin-bottom:24px}.stat-grid{grid-template-columns:1fr 1fr;gap:12px}.stat{height:auto;min-height:120px;padding:14px}.stat h2{font-size:16px;white-space:normal}.stat strong{font-size:44px}.users .user-total strong{font-size:38px}.users .user-total span{font-size:11px}.toolbar{gap:10px}.user-row{font-size:11px}.farmer-row{grid-template-columns:32px 1fr}.row-actions{grid-column:2;grid-row:auto;align-items:flex-start}}
.pending,.approved,.flagged{display:flex;flex-direction:column;align-items:center}.pending strong,.approved strong,.flagged strong{flex:1;display:flex;align-items:center;justify-content:center;margin:0;line-height:1}
.user-row{min-height:148px;align-items:start}.user-id-label,.farmer-id-label{line-height:1.35}.farmer-row{min-height:148px}.row-actions{align-items:flex-start;gap:44px;padding-left:20px}.request-flag-button{position:absolute;top:14px;right:18px}.farmer-row .request-status{padding-top:2px}.farmer-row .review-button{align-self:center;min-width:170px}
.farmer-row{box-sizing:border-box;min-height:142px;padding:7px 14px;grid-template-columns:56px minmax(260px,1.65fr) minmax(90px,.55fr) minmax(190px,1fr) minmax(220px,1.15fr) minmax(130px,.8fr) minmax(155px,.8fr) minmax(115px,.6fr);align-items:start;gap:10px;border:3px solid #169bff}.farmer-row .avatar{width:32px;height:32px;margin:5px 0 0 10px}.farmer-row .avatar:after{top:32px;left:-13px;width:58px;height:22px}.farmer-identity{padding-top:3px}.farmer-identity strong{font-size:16px;font-weight:400}.farmer-identity small{font-size:14px}.farmer-field{display:flex;flex-direction:column;gap:22px;padding-top:5px;min-width:0}.farmer-field>span{white-space:nowrap}.farmer-field>strong{font-size:14px;font-weight:400;overflow-wrap:anywhere}.farmer-field.status-field{gap:22px}.farmer-row .row-actions{grid-column:7;grid-row:1;align-items:flex-start;padding:0;margin:0;gap:43px}.farmer-row .row-actions label{white-space:nowrap;font:14px Arial,sans-serif;padding-top:1px}.farmer-row .row-actions input{width:26px;height:26px;margin:0 6px 0 0;vertical-align:middle}.farmer-row .review-button{align-self:center;min-width:155px;padding:13px 20px;border-radius:12px;font-size:13px}.farmer-row .request-flag-button{position:static;grid-column:8;grid-row:1;justify-self:end;margin-top:5px;white-space:nowrap;font-size:14px}.farmer-row .request-status{color:#e76d27}.farmer-row .request-status.request-flagged{color:#c43d20}
@media(max-width:1250px){.farmer-row{grid-template-columns:48px minmax(180px,1fr) minmax(80px,.55fr) minmax(140px,.9fr) minmax(170px,1fr) minmax(100px,.7fr) 150px 100px;gap:8px}.farmer-row .row-actions{gap:38px}.farmer-row .review-button{min-width:130px}}
@media(max-width:1050px){.farmer-row{grid-template-columns:38px minmax(150px,1fr) 90px 120px}.farmer-row .farmer-field{grid-column:2}.farmer-row .row-actions{grid-column:4;grid-row:1/6;align-items:flex-start}.farmer-row .request-flag-button{grid-column:4;grid-row:6;justify-self:start}.farmer-row .avatar{grid-row:1/3}}
@media(max-width:560px){.farmer-row{grid-template-columns:32px 1fr}.farmer-row .farmer-field{grid-column:2}.farmer-row .row-actions{grid-column:2;grid-row:auto}.farmer-row .request-flag-button{grid-column:2;grid-row:auto}.farmer-row .avatar{grid-row:1/2}}
@media(max-width:1050px){.farmer-row{grid-template-columns:48px minmax(0,1fr) minmax(0,1fr) 150px;grid-auto-flow:row;min-height:0;padding:14px;gap:14px}.farmer-row .avatar{grid-column:1;grid-row:1}.farmer-row .farmer-identity{grid-column:2/4;grid-row:1;min-width:0}.farmer-row .farmer-field{grid-column:auto!important;grid-row:auto;gap:8px}.farmer-row .id-field{grid-column:2!important;grid-row:2}.farmer-row .business-field{grid-column:3!important;grid-row:2}.farmer-row .farm-field{grid-column:2!important;grid-row:3}.farmer-row .status-field{grid-column:3!important;grid-row:3}.farmer-row .farmer-field>span{white-space:normal;color:#555}.farmer-row .row-actions{grid-column:4;grid-row:1/4;gap:30px;padding:0}.farmer-row .review-button{min-width:120px}.farmer-row .request-flag-button{grid-column:4;grid-row:4;justify-self:start}}
@media(max-width:650px){.farmer-row{grid-template-columns:42px minmax(0,1fr);gap:12px}.farmer-row .farmer-identity{grid-column:2;grid-row:1}.farmer-row .id-field,.farmer-row .business-field,.farmer-row .farm-field,.farmer-row .status-field{grid-column:2!important;grid-row:auto}.farmer-row .row-actions{grid-column:2;grid-row:auto;gap:16px;align-items:flex-start}.farmer-row .request-flag-button{grid-column:2;grid-row:auto;justify-self:start}.farmer-row .avatar{grid-row:1}.farmer-row .row-actions label{font-size:12px}.farmer-row .row-actions input{width:20px;height:20px}.farmer-row .review-button{min-width:100px;padding:10px 12px}}
@media(max-width:1050px) and (min-width:761px){.farmer-row{grid-template-columns:42px minmax(125px,1.25fr) minmax(55px,.55fr) minmax(95px,.85fr) minmax(120px,1fr) minmax(70px,.6fr) minmax(110px,.9fr) minmax(75px,.65fr);gap:6px;padding:8px;min-height:142px}.farmer-row .avatar{grid-column:1;grid-row:1}.farmer-row .farmer-identity{grid-column:2;grid-row:1}.farmer-row .farmer-identity small{font-size:11px}.farmer-row .farmer-field{grid-row:1;gap:20px;padding-top:5px}.farmer-row .farmer-field>span,.farmer-row .farmer-field>strong{font-size:11px;white-space:normal;overflow-wrap:anywhere}.farmer-row .id-field{grid-column:3}.farmer-row .business-field{grid-column:4}.farmer-row .farm-field{grid-column:5}.farmer-row .status-field{grid-column:6}.farmer-row .row-actions{grid-column:7;grid-row:1;gap:40px;align-items:flex-start}.farmer-row .row-actions label{font-size:12px}.farmer-row .row-actions input{width:19px;height:19px}.farmer-row .review-button{min-width:95px;padding:10px 8px;font-size:11px}.farmer-row .request-flag-button{grid-column:8;grid-row:1;font-size:10px;white-space:normal;justify-self:end;margin-top:5px}}
@media(max-width:760px) and (min-width:651px){.farmer-row{grid-template-columns:42px minmax(0,1fr) minmax(0,1fr) 125px;min-height:0;padding:12px;gap:12px}.farmer-row .avatar{grid-column:1;grid-row:1}.farmer-row .farmer-identity{grid-column:2/4;grid-row:1}.farmer-row .id-field{grid-column:2!important;grid-row:2}.farmer-row .business-field{grid-column:3!important;grid-row:2}.farmer-row .farm-field{grid-column:2!important;grid-row:3}.farmer-row .status-field{grid-column:3!important;grid-row:3}.farmer-row .row-actions{grid-column:4;grid-row:1/4;gap:24px}.farmer-row .request-flag-button{grid-column:4;grid-row:4;justify-self:start}}
</style>
<style scoped>.admin-profile{width:auto;height:auto;margin-right:48px;padding:12px 22px;border:1px solid #a4b7ad;border-radius:8px;background:transparent;color:#fff;font:16px Arial,sans-serif;position:static;cursor:pointer}.admin-profile:before,.admin-profile:after{display:none}</style>
<style scoped>
.approve-request-button{border:0;border-radius:10px;padding:11px 20px;background:#5da47f;color:#fff;font:13px 'DM Mono',monospace;cursor:pointer}
.approve-request-button:disabled{cursor:wait;opacity:.65}
.revoke-farmer-button{margin-top:10px;border:1px solid #b4232d;border-radius:6px;background:#fff;color:#b4232d;padding:7px 10px;font-size:12px;cursor:pointer}
.revoke-farmer-button:disabled{cursor:wait;opacity:.65}
.document-modal-backdrop{position:fixed;inset:0;z-index:20;display:grid;place-items:center;background:#0008;padding:20px}
.document-modal{width:min(100%,900px);max-height:min(90vh,1000px);overflow:auto;border-radius:12px;background:#fff;padding:22px;box-shadow:0 16px 48px #0005}
.document-modal>header{display:flex;justify-content:space-between;align-items:center;gap:16px;border-bottom:1px solid #ddd;padding-bottom:12px;margin-bottom:16px}
.document-modal h2{margin:0;font-size:22px}.document-modal>header button{border:0;background:none;font-size:30px;cursor:pointer}
.document-preview{border:1px solid #ddd;border-radius:8px;padding:12px;margin:14px 0}.document-preview-title{display:flex;justify-content:space-between;gap:16px;overflow-wrap:anywhere;margin-bottom:12px}.document-preview-title a{color:#28764e;white-space:nowrap}
.document-preview img,.document-preview iframe{display:block;width:100%;height:min(65vh,700px);object-fit:contain;border:0;background:#f3f3f3}.legacy-document-note{padding:12px;background:#fff6dc;border-radius:6px}
</style>
