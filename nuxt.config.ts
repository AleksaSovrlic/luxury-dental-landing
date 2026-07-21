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

export default defineNuxtConfig({
  compatibilityDate: '2026-07-19',
  devtools: { enabled: false },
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
      title: 'Lumera Dental — Digital Precision, Human Care',
      script: [
        {
          key: 'hero-intro-prepaint',
          tagPosition: 'head',
          innerHTML: heroIntroPrepaint,
        },
      ],
      meta: [
        {
          name: 'description',
          content: 'Lumera Dental pairs digital planning, refined aesthetics, and care designed around you.',
        },
        { name: 'robots', content: 'noindex, nofollow, noarchive' },
        { name: 'theme-color', content: '#f7f8fa' },
      ],
    },
  },
  typescript: {
    strict: true,
    typeCheck: false,
  },
})
