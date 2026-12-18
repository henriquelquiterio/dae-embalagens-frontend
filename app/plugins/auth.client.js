import { useAuthStore } from '~/stores/auth-store.js'

export default defineNuxtPlugin(async () => {
    const authStore = useAuthStore()

    if (authStore.token) {
        try {
            await authStore.fetchUser()
        } catch (error) {
            console.warn('Não foi possível revalidar a sessão:', error?.message || error)
        }
    }
})