
export default defineNuxtConfig({
  modules: ['@pinia/nuxt'],

  compatibilityDate: '2025-07-15',

  devtools: {
    enabled: true
  },

  runtimeConfig: {
    public: {
      apiBase: '/api'
    }
  },

  routeRules: {
    '/api/**': {
      proxy: 'http://127.0.0.1:8080/monitorizacao/api/**'
    }
  }
})
