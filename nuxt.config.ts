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
