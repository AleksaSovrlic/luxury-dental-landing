import { clinicProfile } from './app/config/clinic'

const siteTitle = `${clinicProfile.brand.name} — ${clinicProfile.brand.tagline}`
const siteDescription =
  `${clinicProfile.brand.name} pairs digital planning, refined aesthetics, and care designed around you.`
const heroIntroPrepaint = `
(() => {
  const className = 'hero-intro-prepaint'
  const recoveryKey = '__lumeraHeroIntroRecovery'
  const root = document.documentElement

  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.remove(className)
      return
    }

    root.classList.add(className)
    let timer

    function cancel() {
      if (timer !== undefined) window.clearTimeout(timer)
      window.removeEventListener('load', armRecovery)
      delete window[recoveryKey]
    }

    function recover() {
      root.classList.remove(className)
      cancel()
    }

    function armRecovery() {
      timer = window.setTimeout(recover, 4000)
    }

    window[recoveryKey] = { cancel }

    if (document.readyState === 'complete') armRecovery()
    else window.addEventListener('load', armRecovery, { once: true })
  } catch {
    root.classList.remove(className)
    delete window[recoveryKey]
  }
})()
`

const cinematicTransitionPrepaint = `
(() => {
  const className = 'cinematic-transition-prepaint'
  const recoveryKey = '__lumeraCinematicTransitionRecovery'
  const root = document.documentElement

  try {
    const desktop = window.matchMedia('(min-width: 641px)').matches
    const mobile = window.matchMedia('(max-width: 640px)').matches
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const cinematicViewport = desktop || mobile

    if (desktop) {
      root.setAttribute('data-cinematic-wide', reducedMotion ? 'fallback' : 'pending')
    }

    if (mobile) {
      root.setAttribute('data-cinematic-mobile', reducedMotion ? 'fallback' : 'pending')
    }

    if (!cinematicViewport || reducedMotion) {
      root.classList.remove(className)
      return
    }

    root.classList.add(className)
    let timer

    function cancel() {
      if (timer !== undefined) window.clearTimeout(timer)
      window.removeEventListener('load', armRecovery)
      delete window[recoveryKey]
    }

    function recover() {
      root.classList.remove(className)
      if (desktop) {
        root.setAttribute('data-cinematic-wide', 'fallback')
        document.dispatchEvent(new CustomEvent('lumera:cinematic-wide-fallback'))
      }
      if (mobile) {
        root.setAttribute('data-cinematic-mobile', 'fallback')
        document.dispatchEvent(new CustomEvent('lumera:cinematic-mobile-fallback'))
      }
      cancel()
    }

    function armRecovery() {
      timer = window.setTimeout(recover, 5000)
    }

    window[recoveryKey] = { cancel, recover }

    if (document.readyState === 'complete') armRecovery()
    else window.addEventListener('load', armRecovery, { once: true })
  } catch {
    root.classList.remove(className)
    if (window.matchMedia('(min-width: 641px)').matches) {
      root.setAttribute('data-cinematic-wide', 'fallback')
    }
    if (window.matchMedia('(max-width: 640px)').matches) {
      root.setAttribute('data-cinematic-mobile', 'fallback')
    }
    delete window[recoveryKey]
  }
})()
`

export default defineNuxtConfig({
  compatibilityDate: '2026-07-19',
  devtools: { enabled: false },
  routeRules: {
    '/**': {
      headers: {
        'permissions-policy': 'camera=(), microphone=(), geolocation=()',
        'referrer-policy': 'strict-origin-when-cross-origin',
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'SAMEORIGIN',
      },
    },
  },
  css: [
    '@fontsource/instrument-serif/400.css',
    '@fontsource-variable/manrope/index.css',
    '~/assets/styles/tokens.css',
    '~/assets/styles/global.css',
    '~/assets/styles/hero.css',
  ],
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: siteTitle,
      script: [
        {
          key: 'cinematic-transition-prepaint',
          tagPosition: 'head',
          innerHTML: cinematicTransitionPrepaint,
        },
        {
          key: 'hero-intro-prepaint',
          tagPosition: 'head',
          innerHTML: heroIntroPrepaint,
        },
      ],
      meta: [
        {
          name: 'description',
          content: siteDescription,
        },
        { name: 'robots', content: 'noindex, nofollow, noarchive' },
        { name: 'theme-color', content: '#f7f8fa' },
        { property: 'og:type', content: 'website' },
        { property: 'og:title', content: siteTitle },
        { property: 'og:description', content: siteDescription },
        { name: 'twitter:card', content: 'summary' },
        { name: 'twitter:title', content: siteTitle },
        { name: 'twitter:description', content: siteDescription },
      ],
    },
  },
  typescript: {
    strict: true,
    typeCheck: false,
  },
})
