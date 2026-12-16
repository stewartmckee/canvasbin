<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import McpConnect from '../components/McpConnect.vue'
import { listConnections, openBillingPortal, revokeConnection, startCheckout } from '../api.js'
import { auth, currentUser, isAdmin, loadMe, logout, myTeams, safeNext } from '../auth.js'
import { track } from '../analytics.js'
import { isPaidPlan, planName, site } from '../site.js'

const route = useRoute()
const router = useRouter()
if (route.query.billing === 'success') track('checkout-complete', { plan: 'individual' })
const busy = ref(false)
const error = ref('')

const me = computed(() => auth.me)
const plan = computed(() => me.value?.plan || 'free')
const isPaid = computed(() => isPaidPlan(plan.value))
const quotaText = computed(() => {
  const m = me.value
  if (!m) return ''
  if (auth.signalProduct) return m.page_count ? 'Your site is live' : 'Create your site'
  return m.quota > 0 ? `${m.page_count} of ${m.quota} pages` : `${m.page_count} pages`
})
const periodEnd = computed(() => {
  const d = currentUser.value?.current_period_end
  return d ? new Date(d).toLocaleDateString() : ''
})

async function go(fn) {
  busy.value = true
  error.value = ''
  try {
    const res = await fn()
    if (res.url) {
      window.location.href = res.url
      return
    }
    await loadMe()
    busy.value = false
  } catch (e) {
    error.value = e.message
    busy.value = false
  }
}

async function signOut() {
  await logout()
  router.replace({ name: 'home' })
}

const apps = ref(null)
const appsError = ref('')
const revoking = ref('')

async function loadApps() {
  try {
    apps.value = (await listConnections()).apps
  } catch (e) {
    appsError.value = e.message
  }
}

async function disconnect(app) {
  if (!window.confirm(`Disconnect ${app.client_name}? It will need to sign in again to use your account.`)) return
  revoking.value = app.client_id
  appsError.value = ''
  try {
    await revokeConnection(app.client_id)
    apps.value = apps.value.filter((a) => a.client_id !== app.client_id)
  } catch (e) {
    appsError.value = e.message
  } finally {
    revoking.value = ''
  }
}

const fmtDate = (d) => new Date(d).toLocaleDateString()

// While a new user is confirming their email mid-connect, watch for the
// verification (usually clicked in another tab) and carry on to consent.
let verifyPoll = null

onMounted(() => {
  loadApps()
  const next = safeNext(route.query.next)
  if (!next.startsWith('/oauth/')) return
  if (currentUser.value?.email_verified_at) {
    window.location.assign(next)
    return
  }
  verifyPoll = setInterval(async () => {
    if (document.hidden) return
    await loadMe()
    if (currentUser.value?.email_verified_at) {
      clearInterval(verifyPoll)
      window.location.assign(next)
    }
  }, 4000)
})

onUnmounted(() => clearInterval(verifyPoll))
</script>

<template>
  <div class="account">
    <h1>Account</h1>
    <p v-if="route.query.connect === 'verify' && !currentUser.email_verified_at" class="notice">
      One more step: we've emailed a link to <strong>{{ currentUser.email }}</strong>. Click it to confirm your email
      and you'll go straight on to finish connecting. This page will also carry on by itself once you've confirmed.
      Can't find it? Use <strong>Resend email</strong> in the banner above.
    </p>
    <p v-if="route.query.billing === 'success'" class="notice">Thanks! Your plan will update in a moment.</p>
    <p v-if="route.query.upgrade === 'failed'" class="notice error">
      Your account is ready, but checkout couldn't be opened. Use Upgrade to Individual below to try again.
    </p>
    <p v-if="error" class="notice error">{{ error }}</p>
    <div class="home-grid">
      <section class="panel">
        <h2>Profile</h2>
        <dl class="facts">
          <dt>Email</dt>
          <dd>{{ currentUser.email }}</dd>
          <template v-if="currentUser.display_name">
            <dt>Name</dt>
            <dd>{{ currentUser.display_name }}</dd>
          </template>
        </dl>
        <div class="notice-actions">
          <RouterLink v-if="isAdmin" to="/admin" class="btn small">Admin</RouterLink>
          <button type="button" class="btn small" @click="signOut">Sign out</button>
        </div>
      </section>

      <section class="panel">
        <h2>Plan</h2>
        <dl class="facts">
          <dt>Current plan</dt>
          <dd>{{ planName(plan) }}</dd>
          <dt>Usage</dt>
          <dd>{{ quotaText }}</dd>
          <template v-if="currentUser.subscription_status && currentUser.subscription_status !== 'none'">
            <dt>Subscription</dt>
            <dd>
              {{ currentUser.subscription_status }}
              <span v-if="periodEnd" class="muted">
                · {{ currentUser.cancel_at_period_end ? 'ends' : 'renews' }} {{ periodEnd }}
              </span>
            </dd>
          </template>
        </dl>
        <div v-if="auth.billingEnabled" class="notice-actions">
          <button
            v-if="plan !== 'pro'"
            type="button"
            :class="isPaid ? 'btn' : 'btn primary'"
            :disabled="busy"
            @click="go(() => startCheckout('pro'))"
          >
            {{
              auth.signalProduct
                ? isPaid
                  ? 'Manage subscription'
                  : `Upgrade to ${site.name}`
                : isPaid
                  ? 'Switch to Individual'
                  : 'Upgrade to Individual'
            }}
          </button>
          <button v-if="isPaid" type="button" class="btn" :disabled="busy" @click="go(openBillingPortal)">
            Manage billing
          </button>
        </div>
        <p v-if="!auth.billingEnabled" class="muted small">Billing is not enabled on this server.</p>
      </section>
    </div>

    <section v-if="!auth.signalProduct" class="panel mt">
      <div class="team-section-head">
        <h2>Teams</h2>
        <RouterLink to="/teams/new" class="btn small">Start a team</RouterLink>
      </div>
      <p v-if="!myTeams.length" class="muted">
        A team is a shared space where every member can view, edit and comment on the same pages.
        <RouterLink to="/pricing">See pricing</RouterLink>.
      </p>
      <ul v-else class="recent">
        <li v-for="t in myTeams" :key="t.id">
          <RouterLink :to="`/teams/${t.id}`">{{ t.name }}</RouterLink>
          <span class="badge" :class="t.active ? 'ok' : 'warn'">{{ t.active ? 'Active' : 'Not subscribed' }}</span>
          <span class="muted small">{{ t.role }} · {{ t.member_count }} members · {{ t.page_count }} pages</span>
        </li>
      </ul>
    </section>

    <section class="panel mt">
      <h2>Connected apps</h2>
      <p v-if="appsError" class="notice error">{{ appsError }}</p>
      <p v-if="apps && !apps.length" class="muted">No assistants are signed in to your account.</p>
      <ul v-else-if="apps" class="connected-apps">
        <li v-for="app in apps" :key="app.client_id">
          <div>
            <strong>{{ app.client_name }}</strong>
            <span class="muted small">
              · connected {{ fmtDate(app.connected_at) }} · last active {{ fmtDate(app.last_used_at) }}
            </span>
          </div>
          <button
            type="button"
            class="btn small danger"
            :disabled="revoking === app.client_id"
            @click="disconnect(app)"
          >
            Disconnect
          </button>
        </li>
      </ul>
    </section>

    <section class="panel mt">
      <h2>Connect an AI assistant</h2>
      <p class="muted">
        Add Canvasbin as a connector (MCP server) so your assistant can publish pages straight into your library.
      </p>
      <McpConnect />
    </section>
  </div>
</template>
