import { defineStore } from 'pinia'

export const useAuthStore = defineStore('authStore', () => {
    const config = useRuntimeConfig()
    const api = config.public.apiBase

    const cookieOptions = {
        maxAge: 60 * 60, // alinhado com JWT_EXPIRATION_SECONDS=3600
        sameSite: 'lax',
        path: '/',
    }

    const token = useCookie('auth_token', cookieOptions)
    const user = useCookie('auth_user', cookieOptions)

    const isAuthenticated = computed(() => Boolean(token.value))
    const role = computed(() => user.value?.role ?? null)
    const clientId = computed(() => user.value?.clientId ?? null)
    const isClient = computed(() => role.value === 'Client')
    const isManager = computed(() => role.value === 'Manager')
    const isLogisticsOperator = computed(() => role.value === 'LogisticsOperator')

    function setSession(newToken, newUser) {
        token.value = newToken
        user.value = newUser
    }

    function logout() {
        token.value = null
        user.value = null
    }

    async function fetchUser() {
        if (!token.value) {
            user.value = null
            return null
        }

        try {
            const data = await $fetch(`${api}/auth/user`, {
                method: 'GET',
                headers: {
                    Accept: 'application/json',
                    Authorization: `Bearer ${token.value}`,
                },
            })
            user.value = data
            return data
        } catch (error) {
            const status = error?.response?.status ?? error?.statusCode
            if (status === 401) {
                logout()
            }
            throw error
        }
    }

    async function login(username, password) {
        const jwt = await $fetch(`${api}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'text/plain',
            },
            body: { username, password },
        })

        const cleanToken = typeof jwt === 'string' ? jwt.trim() : ''
        if (!cleanToken) {
            throw new Error('Token JWT inválido recebido do servidor.')
        }

        token.value = cleanToken
        try {
            return await fetchUser()
        } catch (error) {
            logout()
            throw error
        }
    }

    return {
        token,
        user,
        isAuthenticated,
        role,
        clientId,
        isClient,
        isManager,
        isLogisticsOperator,
        setSession,
        login,
        fetchUser,
        logout,
    }
})