import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

export interface AuthUser { id: string; phone: string; name: string; role: 'FARMER' | 'BUYER' | 'ADMIN' }

const TOKEN_KEY = 'taste-access-token'
const USER_KEY = 'taste-user'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem(TOKEN_KEY) ?? '')
  const user = ref<AuthUser | null>(readUser())
  const isAuthenticated = computed(() => Boolean(token.value && user.value))

  function readUser(): AuthUser | null {
    try { return JSON.parse(localStorage.getItem(USER_KEY) ?? 'null') as AuthUser | null }
    catch { return null }
  }
  function setSession(accessToken: string, currentUser: AuthUser) {
    token.value = accessToken
    user.value = currentUser
    localStorage.setItem(TOKEN_KEY, accessToken)
    localStorage.setItem(USER_KEY, JSON.stringify(currentUser))
  }
  function clearSession() {
    token.value = ''
    user.value = null
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  }
  function updateUser(currentUser: AuthUser) {
    user.value = currentUser
    localStorage.setItem(USER_KEY, JSON.stringify(currentUser))
  }
  return { token, user, isAuthenticated, setSession, clearSession, updateUser }
})
