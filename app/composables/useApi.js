import { useAuthStore } from '~/stores/auth-store.js'

export function extractApiError(error, fallback = 'Ocorreu um erro ao comunicar com o servidor.') {
    const data = error?.data ?? error?.response?._data

    if (data && typeof data === 'object' && data.error) {
        return data.error
    }

    if (typeof data === 'string' && data.trim()) {
        try {
            const parsed = JSON.parse(data)
            if (parsed?.error) return parsed.error
        } catch {
            return data.trim()
        }
    }

    const status = error?.response?.status ?? error?.statusCode
    if (status === 401) return 'Sessão expirada ou credenciais inválidas.'
    if (status === 403) return 'Acesso negado: não tens permissão para esta operação.'
    if (status === 404) return 'Recurso não encontrado.'

    return error?.message || fallback
}

export function useApi() {
    const config = useRuntimeConfig()
    const authStore = useAuthStore()

    async function apiFetch(path, options = {}) {
        const {
            auth = true,
            redirectOn401 = true,
            headers: customHeaders = {},
            ...fetchOptions
        } = options

        const headers = {
            Accept: 'application/json',
            ...customHeaders,
        }

        if (auth && authStore.token && !headers.Authorization && !headers.authorization) {
            headers.Authorization = `Bearer ${authStore.token}`
        }

        const url = path.startsWith('http')
            ? path
            : `${config.public.apiBase}${path.startsWith('/') ? path : `/${path}`}`

        try {
            return await $fetch(url, {
                ...fetchOptions,
                headers,
            })
        } catch (error) {
            const status = error?.response?.status ?? error?.statusCode
            if (status === 401 && auth) {
                authStore.logout()
                if (redirectOn401 && import.meta.client) {
                    await navigateTo('/auth/login')
                }
            }
            throw error
        }
    }

    return { apiFetch, extractApiError }
}