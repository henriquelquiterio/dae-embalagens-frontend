<script setup>
import { useAuthStore } from '~/stores/auth-store.js'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const {
  user,
  isAuthenticated,
  isClient,
  isManager,
  isLogisticsOperator,
} = storeToRefs(authStore)

async function logout() {
  authStore.logout()
  await router.push('/auth/login')
}
</script>

<template>
  <div>
    <nav>
      <nuxt-link to="/">Início</nuxt-link>
      | <nuxt-link to="/sensors/simulate">Simulador Sensores</nuxt-link>

      <template v-if="!isAuthenticated">
        | <nuxt-link to="/auth/login">Login</nuxt-link>
      </template>

      <template v-else>
        <template v-if="isLogisticsOperator">
          | <nuxt-link to="/orders/create">Criar Encomenda</nuxt-link>
        </template>

        <template v-if="isManager || isClient">
          | <nuxt-link to="/orders">{{ isClient ? 'Minhas Encomendas' : 'Encomendas' }}</nuxt-link>
        </template>

        <template v-if="isManager">
          | <nuxt-link to="/sensors">Sensores</nuxt-link>
        </template>

        | <span v-if="user">
            Olá, {{ user.name }} ({{ user.role }}<template v-if="user.clientId"> #{{ user.clientId }}</template>)
          </span>
        | <a href="#" @click.prevent="logout">Logout</a>
      </template>
    </nav>

    <hr />

    <p v-if="route.query.denied === '1'" role="alert" style="color: #b91c1c;">
      Não tens permissão para aceder à página solicitada.
    </p>

    <div>
      <slot />
    </div>
  </div>
</template>