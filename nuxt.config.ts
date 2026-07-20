export default defineNuxtConfig({
  compatibilityDate: '2026-07-19',
  devtools: { enabled: false },
  css: [
    '@fontsource/instrument-serif/400.css',
    '@fontsource-variable/manrope/index.css',
    '~/assets/styles/tokens.css',
    '~/assets/styles/global.css',
  ],
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Dental Clinic — Cinematic Concept',
      meta: [
        {
          name: 'description',
          content: 'An original cinematic dental-clinic concept exploring digital precision, refined aesthetics, and human care.',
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
