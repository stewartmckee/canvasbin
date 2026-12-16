import { computed, reactive } from 'vue'
import { getConfig, getMe, logoutRequest, startCheckout } from './api.js'
import { applySiteConfig, site } from './site.js'

// Shared auth state. `me` is the /api/me payload: { user, is_admin, plan, quota, page_count, teams, ... }.
export const auth = reactive({
  ready: false,
  accounts: false,
  billingEnabled: false,
  teamBillingEnabled: false,
  signalBillingEnabled: false,
  signalProduct: false,
  freeQuota: 5,
  proQuota: 100,
  signalQuota: 100,
  teamQuota: 1000,
  updates: false,
  me: null,
})

export const accountsEnabled = computed(() => auth.accounts)
export const currentUser = computed(() => auth.me?.user || null)
export const isAdmin = computed(() => Boolean(auth.me?.is_admin))
export const myTeams = computed(() => auth.me?.teams || [])
export const activeTeams = computed(() => myTeams.value.filter((t) => t.active))
export const inActiveTeam = computed(() => activeTeams.value.length > 0)

export async function loadMe() {
  if (!auth.accounts) {
    auth.me = null
    return null
  }
  try {
    auth.me = await getMe()
  } catch {
    auth.me = null
  }
  return auth.me
}

let initPromise = null

// initAuth loads the public config and, if accounts are on, the current session.
export function initAuth() {
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const cfg = await getConfig()
        auth.accounts = Boolean(cfg?.accounts)
        auth.billingEnabled = Boolean(cfg?.billing_enabled)
        auth.teamBillingEnabled = Boolean(cfg?.team_billing_enabled)
        auth.signalBillingEnabled = Boolean(cfg?.signal_billing_enabled)
        auth.signalProduct = Boolean(cfg?.signal_product)
        applySiteConfig(cfg)
        if (cfg?.free_quota) auth.freeQuota = cfg.free_quota
        if (cfg?.pro_quota) auth.proQuota = cfg.pro_quota
        if (cfg?.signal_quota) auth.signalQuota = cfg.signal_quota
        if (cfg?.team_quota) auth.teamQuota = cfg.team_quota
        auth.updates = Boolean(cfg?.updates)
      } catch {
        auth.accounts = false
      }
      await loadMe()
      auth.ready = true
    })()
  }
  return initPromise
}

// safeNext returns an in-app path to continue to after sign-in, or '/'.
// Rejects protocol-relative ("//host") and backslash tricks that browsers
// treat as another origin.
export function safeNext(value) {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/'
  if (value.startsWith('//') || value.startsWith('/\\') || value.includes('\\')) return '/'
  return value
}

// connectingApp describes an OAuth connect flow in progress: an AI app sent
// the visitor here to sign up or sign in before its consent screen. app is
// display text from the redirect; the consent screen shows the real name.
export function connectingApp(query) {
  const next = safeNext(query.next)
  if (!next.startsWith('/oauth/authorize?')) return null
  const app = typeof query.app === 'string' ? query.app.trim().slice(0, 40) : ''
  return { next, app, label: app || 'your AI assistant' }
}

// continueAfterSignIn carries on with the plan the visitor picked before signing
// in: Stripe Checkout for Individual or Signal, team setup for Team. It returns false when
// there's nothing to continue so the caller navigates as usual.
export async function continueAfterSignIn(plan, router) {
  if (plan === 'team' && router) {
    await router.replace({ name: 'team-new' })
    return true
  }
  const enabled =
    plan === 'pro'
      ? auth.billingEnabled
      : plan === 'signal' && !auth.signalProduct
        ? auth.signalBillingEnabled
        : false
  if (!enabled || auth.me?.plan === plan) return false
  const res = await startCheckout(plan)
  if (res.url) {
    window.location.assign(res.url)
  } else {
    await loadMe()
  }
  return true
}

export async function logout() {
  try {
    await logoutRequest()
  } finally {
    auth.me = null
  }
}
