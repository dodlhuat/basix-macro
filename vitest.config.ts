import { defineVitestConfig } from '@nuxt/test-utils/config'

export default defineVitestConfig({
  // Nuxt replaces these at build time; the app is client-only (ssr: false).
  define: {
    'import.meta.client': 'true',
    'import.meta.server': 'false',
  },
  test: {
    environment: 'happy-dom',
    include: ['tests/**/*.test.ts'],
    globals: true,
  },
})
