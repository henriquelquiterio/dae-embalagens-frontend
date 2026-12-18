<template>
  <div>
    <h2>{{ isClient ? 'Minhas Encomendas' : 'Gestão de Encomendas' }}</h2>
    <nuxt-link v-if="isLogisticsOperator" to="/orders/create">
      <button>+ Criar Nova Encomenda (EP01)</button>
    </nuxt-link>
    <hr>

    <h3>Consultar Encomenda por ID (EP09)</h3>
    <form @submit.prevent="goToOrder">
      <input v-model.number="searchOrderId" type="number" placeholder="Ex: 23456" required />
      <button type="submit">Ver Detalhes</button>
    </form>

    <div v-if="error" style="color: #b91c1c; margin-top: 12px;">
      {{ extractApiError(error, 'Erro ao carregar encomendas.') }}
    </div>

    <div v-else-if="orders && orders.length > 0">
      <hr>
      <h3>Lista de Encomendas</h3>
      <table>
        <thead>
        <tr>
          <th>Order ID</th>
          <th>Estado</th>
          <th>Ações</th>
        </tr>
        </thead>
        <tbody>
        <tr v-for="order in orders" :key="order.orderId">
          <td>{{ order.orderId }}</td>
          <td>{{ order.status }}</td>
          <td>
            <nuxt-link :to="`/orders/${order.orderId}`">Detalhes</nuxt-link>
          </td>
        </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { useAuthStore } from '~/stores/auth-store.js'
import { useApi } from '~/composables/useApi.js'

const router = useRouter()
const authStore = useAuthStore()
const { isClient, isLogisticsOperator } = storeToRefs(authStore)
const { apiFetch, extractApiError } = useApi()

const searchOrderId = ref(null)

function goToOrder() {
  if (searchOrderId.value) {
    router.push(`/orders/${searchOrderId.value}`)
  }
}

const { data: orders, error } = await useAsyncData(
    'orders-list',
    () => apiFetch('/orders'),
    { default: () => [] }
)
</script>