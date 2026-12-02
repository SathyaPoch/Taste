<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { normalizeCambodianPhone, signUpWithPhone } from '@/services/authService'

const router = useRouter()
const name = ref('')
const phone = ref('')
const password = ref('')
const role = ref<'BUYER' | 'FARMER'>('BUYER')
const error = ref('')
const loading = ref(false)

async function signUp() {
  error.value = ''
  loading.value = true
  try {
    await signUpWithPhone(name.value.trim(), normalizeCambodianPhone(phone.value), password.value, role.value)
    await router.push('/browse')
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Unable to create the account.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="auth-screen">
    <form class="auth-card" @submit.prevent="signUp">
      <RouterLink class="back" to="/">Taste</RouterLink>
      <h1>Sign Up</h1>
      <label>Your Name<input v-model="name" required maxlength="100" /></label>
      <label>Phone Number<div class="phone-input"><span>+855</span><input v-model="phone" type="tel" inputmode="numeric" autocomplete="tel-national" required placeholder="12 345 678" /></div></label>
      <label>Account type<select v-model="role"><option value="BUYER">Buyer</option><option value="FARMER">Farmer</option></select></label>
      <label>Password<input v-model="password" type="password" autocomplete="new-password" required minlength="8" /></label>
      <button class="submit" type="submit" :disabled="loading">{{ loading ? 'Creating account…' : 'Create Account' }}</button>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p class="switch">Already have an account? <RouterLink to="/login">Log In</RouterLink></p>
    </form>
  </main>
</template>

<style scoped>
.auth-screen{min-height:100svh;display:grid;place-items:center;padding:24px;background:#fff}.auth-card{width:min(100%,640px);padding:26px clamp(24px,4vw,56px) 38px;border:1px solid #111;border-radius:6px;background:#cbd1ce;display:flex;flex-direction:column;gap:16px}.back{font:16px 'DM Mono',monospace;color:#174b32}.auth-card h1{font:36px 'DM Mono',monospace;text-decoration:underline;margin:0 0 10px}.auth-card label{display:grid;gap:8px;font-size:19px}.auth-card label input,.auth-card select{height:56px;border:1px solid #111;border-radius:28px;padding:0 20px;background:#fff;font-size:18px}.phone-input{height:56px;border:1px solid #111;border-radius:28px;background:#fff;display:flex;align-items:center;overflow:hidden}.phone-input span{padding:0 18px;border-right:1px solid #111}.phone-input input{flex:1;min-width:0;height:100%;border:0!important;border-radius:0!important}.submit{height:60px;border:1px solid #111;border-radius:14px;background:#1b7048;color:#fff;font-size:18px;font-weight:700;cursor:pointer}.terms{font-size:12px;font-style:italic;text-align:center}.switch{font-size:16px;margin:0}.switch a{color:#272186;text-decoration:underline}.error{color:#8d251d;margin:0}
</style>
