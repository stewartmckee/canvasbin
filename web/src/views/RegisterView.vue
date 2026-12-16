<script setup>
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { register } from '../api.js'
import { auth, connectingApp, continueAfterSignIn, safeNext } from '../auth.js'
import { track } from '../analytics.js'
import { site } from '../site.js'

const route = useRoute()
const router = useRouter()
const next = safeNext(route.query.next)
const allowed = auth.signalProduct ? ['pro'] : ['pro', 'team']
const plan = allowed.includes(route.query.plan) ? route.query.plan : ''
// Set when an AI app (Claude, ChatGPT…) sent a visitor with no account here.
const connect = plan ? null : connectingApp(route.query)
const loginQuery = { ...(next !== '/' && { next }), ...(plan && { plan }), ...(connect?.app && { app: connect.app }) }
const loginLink = { path: '/login', query: loginQuery }

const displayName = ref('')
const email = ref('')
const password = ref('')
const busy = ref(false)
const error = ref('')

async function submit() {
  busy.value = true
  error.value = ''
  try {
    auth.me = await register({
      email: email.value,
      password: password.value,
      display_name: displayName.value,
      // The verification email links back to the consent screen.
      ...(connect && { next: connect.next }),
    })
    track('signup', { plan: plan === 'pro' ? 'individual' : plan || 'free', ...(connect && { source: 'connect' }) })
    if (plan) {
      try {
        if (await continueAfterSignIn(plan, router)) return
      } catch {
        // The account exists; the upgrade button on the account page retries.
        await router.replace({ path: '/account', query: { upgrade: 'failed' } })
        return
      }
    }
    // OAuth consent is served by the backend, so it needs a real navigation.
    if (next.startsWith('/oauth/')) {
      window.location.assign(next)
      return
    }
    await router.replace(next)
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div v-if="connect" class="panel auth-card">
    <h1>Connect {{ connect.label }} to Canvasbin</h1>
    <p class="muted">
      Create a free account so {{ connect.label }} can publish pages for you. It takes a minute, and you'll come
      straight back to finish connecting.
    </p>
    <ol class="connect-steps">
      <li>Create your free account</li>
      <li>Confirm your email</li>
      <li>Allow {{ connect.label }} to use Canvasbin</li>
    </ol>
    <p v-if="error" class="notice error">{{ error }}</p>
    <form class="auth-form" @submit.prevent="submit">
      <label>
        Email
        <input v-model="email" type="email" autocomplete="email" required autofocus />
      </label>
      <label>
        Password
        <input v-model="password" type="password" autocomplete="new-password" minlength="8" required />
      </label>
      <button class="btn primary" type="submit" :disabled="busy">
        {{ busy ? 'Creating…' : 'Create free account' }}
      </button>
    </form>
    <div class="connect-signin">
      <span class="muted small">Already have a Canvasbin account?</span>
      <RouterLink :to="loginLink" class="btn small">Sign in instead</RouterLink>
    </div>
  </div>
  <div v-else class="panel auth-card">
    <h1>
      {{
        plan === 'pro'
          ? auth.signalProduct
            ? `Subscribe to ${site.name}`
            : 'Start with Individual'
          : plan === 'team'
            ? 'Start a team'
            : auth.signalProduct
              ? 'Start your free trial'
              : 'Create an account'
      }}
    </h1>
    <p v-if="plan === 'pro'" class="notice">Create your account, then you'll go straight to secure checkout.</p>
    <p v-else-if="plan === 'team'" class="notice">
      Create your account, then name your team. You'll verify your email before checkout.
    </p>
    <p v-else-if="auth.signalProduct" class="muted">
      One site, email updates, and your AI assistant—verify your email, then create your page.
    </p>
    <p v-else class="muted">Keep your pages in a library, share them with a link and claim anonymous pages.</p>
    <p v-if="error" class="notice error">{{ error }}</p>
    <form class="auth-form" @submit.prevent="submit">
      <label>
        Name <span class="muted small">(optional)</span>
        <input v-model="displayName" autocomplete="name" />
      </label>
      <label>
        Email
        <input v-model="email" type="email" autocomplete="email" required autofocus />
      </label>
      <label>
        Password
        <input v-model="password" type="password" autocomplete="new-password" minlength="8" required />
      </label>
      <button class="btn primary" type="submit" :disabled="busy">
        {{
          busy
            ? 'Creating…'
            : plan === 'pro'
              ? 'Continue to payment'
              : plan === 'team'
                ? 'Continue'
                : 'Create account'
        }}
      </button>
    </form>
    <p class="muted small">Already have an account? <RouterLink :to="loginLink">Sign in</RouterLink></p>
  </div>
</template>
