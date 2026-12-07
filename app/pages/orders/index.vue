<template>
  <div>
    <h2>Gestão de Encomendas</h2>
    <nuxt-link to="/orders/create">
      <button>+ Criar Nova Encomenda (EP01)</button>
    </nuxt-link>
    <hr>

    <h3>Consultar Encomenda por ID (EP09)</h3>
    <form @submit.prevent="goToOrder">
      <input v-model.number="searchOrderId" type="number" placeholder="Ex: 23456" required />
      <button type="submit">Ver Detalhes</button>
    </form>

    <div v-if="orders && orders.length > 0">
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
import { useAuthStore } from "~/stores/auth-store.js"

const router = useRouter()
const config = useRuntimeConfig()
const api = config.public.apiBase
const authStore = useAuthStore()
const { token } = storeToRefs(authStore)

const searchOrderId = ref(null)

function goToOrder() {
  if (searchOrderId.value) {
    router.push(`/orders/${searchOrderId.value}`)
  }
}

// Caso tenhas implementado GET /api/orders no backend, carrega a lista; caso contrário, ignora sem quebrar a página
const { data: orders } = await useFetch(`${api}/orders`, {
  headers: computed(() => ({
    Accept: 'application/json',
    ...(token.value ? { Authorization: `Bearer ${token.value}` } : {})
  }))
})
</script>