<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { resendVerification } from '../api.js'
import { connectingApp, currentUser } from '../auth.js'

const route = useRoute()

const state = ref('idle') // idle | sending | sent | error
const error = ref('')

async function resend() {
  state.value = 'sending'
  error.value = ''
  try {
    // Mid-connect, the new link should also return to the consent screen.
    await resendVerification(currentUser.value.email, connectingApp(route.query)?.next)
    state.value = 'sent'
  } catch (e) {
    error.value = e.message
    state.value = 'error'
  }
}
</script>

<template>
  <div class="verify-banner" role="status">
    <span>
      Please verify your email address. We sent a link to <strong>{{ currentUser.email }}</strong>.
    </span>
    <span v-if="state === 'sent'">Email sent — check your inbox.</span>
    <span v-else-if="state === 'error'">{{ error }}</span>
    <button v-if="state !== 'sent'" type="button" class="link-btn" :disabled="state === 'sending'" @click="resend">
      {{ state === 'sending' ? 'Sending…' : 'Resend email' }}
    </button>
  </div>
</template>
