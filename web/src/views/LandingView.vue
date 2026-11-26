<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import PlanCards from '../components/PlanCards.vue'
import { auth } from '../auth.js'
import { useCases } from '../usecases.js'

const route = useRoute()
const notice = computed(
  () =>
    ({
      invalid: 'That verification link is invalid or has expired. Sign in to request a new one.',
      disabled: 'This account has been disabled.',
    })[route.query.verify] || '',
)

const features = [
  {
    title: 'Two links for every page',
    to: '/features#share',
    body: 'A read-only link for your audience and a private edit link for you and your collaborators.',
  },
  {
    title: 'HTML or Markdown',
    to: '/features#write',
    body: 'Write visually or in source. Every page is a fast web page and a one-click PDF download.',
  },
  {
    title: 'Built for AI agents',
    to: '/connect',
    body: 'Your agent publishes and updates pages through the Canvasbin MCP server. Sign in once and it just works.',
  },
  {
    title: 'Back up agent context',
    to: '/agent-scratchpad/backup-ai-chats',
    body: 'Keep decisions, todos and thread summaries on an agent scratchpad you control — outside any chat app’s history and context window.',
  },
  {
    title: 'Share context across platforms',
    to: '/agent-scratchpad/share-context-across-platforms',
    body: 'One agentic-only page every connected assistant can read and update, so you do not re-brief each tool from scratch.',
  },
  {
    title: 'Live updates',
    to: '/features#share',
    body: 'Edit a page, or let your agent update it, and everyone viewing it sees the change instantly. No reloading needed.',
  },
  {
    title: 'Share with people',
    to: '/pricing#plans',
    body: 'Invite people by email as viewers or editors. Everything you own and everything shared with you, in one library.',
  },
  {
    title: 'A style guide for your team',
    to: '/pricing#plans',
    body: 'On the Team plan, describe how pages should be written. Assistants read it before they publish a team page.',
  },
  {
    title: 'Private by default',
    to: '/features#safety',
    body: 'Unguessable links, pages kept out of search engines, and scripts in your pages run in a locked-down sandbox.',
  },
]
</script>

<template>
  <div class="landing">
    <p v-if="notice" class="notice">{{ notice }}</p>
    <section class="hero">
      <p class="eyebrow">HTML and Markdown hosting for people and AI agents</p>
      <h1>Turn HTML and Markdown — yours or your AI’s — into a page you can share.</h1>
      <p class="lead">
        Canvasbin hosts every page at a shareable link, with a PDF and a private edit link. Connect the Canvasbin MCP
        server and your agent can publish reports, dashboards and prototypes for you, and keep them up to date. You can
        also back up agent context and share the same project notes across every platform.
      </p>
      <div class="hero-actions">
        <RouterLink to="/register" class="btn primary large">Get started free</RouterLink>
        <RouterLink to="/pricing" class="btn large">See pricing</RouterLink>
      </div>
      <p class="muted small">Free for up to {{ auth.freeQuota }} pages. No card needed.</p>
    </section>

    <section class="hero-art" aria-hidden="true">
      <div class="mock">
        <div class="mock-bar"><span /><span /><span /></div>
        <div class="mock-body">
          <div class="mock-title" />
          <div class="mock-line w90" />
          <div class="mock-line w75" />
          <div class="mock-line w82" />
          <div class="mock-links">
            <div class="mock-link read"><strong>Read-only link</strong> canvasbin.dev/x7Qa…html</div>
            <div class="mock-link write"><strong>Edit link</strong> canvasbin.dev/9fLk…</div>
          </div>
        </div>
      </div>
    </section>

    <section id="how-it-works" class="section">
      <h2 class="section-title">How it works</h2>
      <ol class="steps">
        <li>
          <strong>Write or paste</strong>
          <span class="muted">HTML or Markdown, by hand or from your favourite AI assistant.</span>
        </li>
        <li>
          <strong>Get your links</strong>
          <span class="muted">A read-only link to share and an edit link to keep.</span>
        </li>
        <li>
          <strong>Share and update</strong>
          <span class="muted">Send the link, download a PDF, and edit any time — the link stays the same.</span>
        </li>
      </ol>
    </section>

    <section id="features" class="section">
      <h2 class="section-title">Everything you need to share a page</h2>
      <div class="feature-grid">
        <article v-for="f in features" :key="f.title" class="feature">
          <h3><RouterLink :to="f.to">{{ f.title }}</RouterLink></h3>
          <p class="muted">{{ f.body }}</p>
        </article>
      </div>
      <p class="center"><RouterLink to="/features">Explore all features →</RouterLink></p>
    </section>

    <section id="ai" class="section band">
      <div>
        <h2>Let your AI publish for you</h2>
        <p class="muted">
          Ask your agent to turn an answer into a page, and you get a link back — ready to send. It can update the page
          later, and everything it publishes lands in your library.
        </p>
        <p class="related-links">
          <RouterLink to="/connect/claude">Canvasbin for Claude</RouterLink>
          <RouterLink to="/connect/chatgpt">Canvasbin for ChatGPT</RouterLink>
          <RouterLink to="/connect/cursor">Canvasbin for Cursor</RouterLink>
        </p>
      </div>
      <RouterLink to="/connect" class="btn primary">Connect your AI</RouterLink>
    </section>

    <section id="context" class="section band">
      <div>
        <h2>Back up agent context. Share it between platforms.</h2>
        <p class="muted">
          Agent scratchpads are pages your agent keeps outside any single chat app. Back up what matters from your
          conversations, or maintain one living context sheet every connected assistant can pick up — all over the same
          MCP connection.
        </p>
      </div>
      <div class="hero-actions">
        <RouterLink to="/agent-scratchpad/backup-ai-chats" class="btn">Backup AI chats</RouterLink>
        <RouterLink to="/agent-scratchpad/share-context-across-platforms" class="btn primary">
          Share context across platforms
        </RouterLink>
      </div>
    </section>

    <section id="use-cases" class="section">
      <h2 class="section-title">Pages that keep themselves up to date</h2>
      <div class="usecase-cards">
        <RouterLink v-for="u in useCases" :key="u.slug" :to="`/use-cases/${u.slug}`" class="usecase-card">
          <span class="usecase-icon">{{ u.icon }}</span>
          <strong>{{ u.label }}</strong>
          <span class="muted">{{ u.summary }}</span>
          <span class="usecase-more">See live examples →</span>
        </RouterLink>
      </div>
    </section>

    <section id="pricing" class="section">
      <h2 class="section-title">Simple pricing</h2>
      <PlanCards />
      <p class="center"><RouterLink to="/pricing#faq">Pricing questions answered →</RouterLink></p>
    </section>

    <section class="section cta">
      <h2>Start sharing in under a minute</h2>
      <RouterLink to="/register" class="btn primary large">Create your free account</RouterLink>
    </section>

    <p class="center badges">
      <a href="https://serverdex.io/server/io-github-stewartmckee-canvasbin?utm_source=badge">
        <img
          src="https://serverdex.io/brand/badge.svg"
          alt="Canvasbin — listed on Serverdex"
          width="123"
          height="40"
          loading="lazy"
        />
      </a>
    </p>
  </div>
</template>
