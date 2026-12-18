import { useAuthStore } from '~/stores/auth-store.js'

const PUBLIC_PATHS = ['/', '/auth/login', '/sensors/simulate']

function getHomePathForRole(role) {
    if (role === 'LogisticsOperator') {
        return '/orders/create'
    }
    return '/orders'
}

function normalizePath(path) {
    if (!path || path === '/') return '/'
    return path.endsWith('/') ? path.slice(0, -1) : path
}

export default defineNuxtRouteMiddleware((to) => {
    const authStore = useAuthStore()
    const path = normalizePath(to.path)

    if (path === '/auth/login') {
        if (authStore.isAuthenticated) {
            return navigateTo(getHomePathForRole(authStore.role))
        }
        return
    }

    if (PUBLIC_PATHS.includes(path)) {
        return
    }

    if (!authStore.isAuthenticated) {
        return navigateTo({
            path: '/auth/login',
            query: { redirect: to.fullPath },
        })
    }

    const role = authStore.role
    if (!role) {
        return
    }

    const homePath = getHomePathForRole(role)

    // EP03 e EP04 - exclusivas de LogisticsOperator
    const isLogisticsOnly =
        path === '/orders/create' || /^\/orders\/[^/]+\/add-volumes$/.test(path)
    if (isLogisticsOnly && role !== 'LogisticsOperator') {
        return navigateTo({ path: homePath, query: { denied: '1' } })
    }

    // EP09 - encomendas de um cliente específico (Manager)
    const isClientOrders = /^\/clients\/[^/]+\/orders$/.test(path)
    if (isClientOrders && role !== 'Manager') {
        return navigateTo({ path: homePath, query: { denied: '1' } })
    }

    // EP08, EP10, EP11 e EP12 - consulta de encomendas e volumes (Manager e Client)
    const isOrdersRead =
        path === '/orders' ||
        (/^\/orders\/[^/]+$/.test(path) && path !== '/orders/create') ||
        /^\/orders\/[^/]+\/volumes\/[^/]+(?:\/readings)?$/.test(path) ||
        /^\/volumes\/[^/]+\/history$/.test(path)
    if (isOrdersRead && role !== 'Manager' && role !== 'Client') {
        return navigateTo({ path: homePath, query: { denied: '1' } })
    }

    // EP13 - lista global de sensores (Manager)
    if (path === '/sensors' && role !== 'Manager') {
        return navigateTo({ path: homePath, query: { denied: '1' } })
    }

    // EP14 - histórico de um sensor (Manager e Client)
    const isSensorDetail = /^\/sensors\/[^/]+$/.test(path) && path !== '/sensors/simulate'
    if (isSensorDetail && role !== 'Manager' && role !== 'Client') {
        return navigateTo({ path: homePath, query: { denied: '1' } })
    }
})