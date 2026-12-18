<template>
  <div>
    <nuxt-link v-if="isManager || isClient" to="/orders">Voltar às Encomendas</nuxt-link>
    <hr>

    <div v-if="error" style="color: #b91c1c;">
      <h2>Erro ao carregar encomenda {{ orderId }}</h2>
      <p>{{ extractApiError(error, 'Não foi possível carregar a encomenda.') }}</p>
    </div>

    <div v-else-if="order">
      <h2>Encomenda #{{ order.orderId }}</h2>
      <p><strong>Estado:</strong> {{ order.status }}</p>
      <p v-if="order.client || order.clientName || order.clientId">
        <strong>Cliente:</strong>
        {{ order.client?.name || order.clientName }}
        (ID: {{ order.client?.clientId || order.clientId }})
      </p>

      <div style="margin: 15px 0;">
        <template v-if="isLogisticsOperator">
          <button
              v-if="order.status !== 'delivered'"
              @click="markOrderDelivered"
          >
            Marcar Encomenda como Entregue (EP05)
          </button>
          |
          <nuxt-link :to="`/orders/${order.orderId}/add-volumes`">
            <button>Adicionar Volumes (EP06)</button>
          </nuxt-link>
          |
        </template>
        <button @click="refresh">Atualizar Dados</button>
      </div>

      <h3>Volumes</h3>
      <table>
        <thead>
        <tr>
          <th>Volume ID</th>
          <th>Tipo Embalagem</th>
          <th>Produtos</th>
          <th>Estado</th>
          <th>Sensores</th>
          <th v-if="isLogisticsOperator">Ações</th>
        </tr>
        </thead>
        <tbody>
        <tr v-for="vol in order.volumes" :key="vol.volumeId">
          <td>{{ vol.volumeId }}</td>
          <td>{{ vol.packageType }}</td>
          <td>{{ vol.products?.join(', ') }}</td>
          <td>{{ vol.status }}</td>
          <td>
            <ul>
              <li v-for="sensor in vol.sensors" :key="sensor.id || sensor.code">
                {{ sensor.id || sensor.code }} ({{ sensor.type }}) — {{ sensor.active ? 'Ativo' : 'Inativo' }}
              </li>
            </ul>
          </td>
          <td v-if="isLogisticsOperator">
            <button
                v-if="vol.status !== 'delivered'"
                @click="markVolumeDelivered(vol.volumeId)"
            >
              Marcar Volume Entregue (EP07)
            </button>
            <span v-else>Entregue</span>
          </td>
        </tr>
        </tbody>
      </table>
    </div>

    <hr>
    <div v-if="messages.length > 0">
      <h3>Messages</h3>
      <pre>{{ messages }}</pre>
    </div>
  </div>
</template>

<script setup>
import { useAuthStore } from '~/stores/auth-store.js'
import { useApi } from '~/composables/useApi.js'

const route = useRoute()
const orderId = computed(() => route.params.orderId)

const authStore = useAuthStore()
const { isManager, isClient, isLogisticsOperator } = storeToRefs(authStore)
const { apiFetch, extractApiError } = useApi()

const messages = ref([])

const { data: order, error, refresh } = await useAsyncData(
    () => `order-${orderId.value}`,
    () => apiFetch(`/orders/${orderId.value}`),
    { watch: [orderId] }
)

async function markOrderDelivered() {
  try {
    await apiFetch(`/orders/${orderId.value}/status`, {
      method: 'PATCH',
      body: { status: 'delivered' },
      onResponse({ request, response, options }) {
        messages.value.unshift({
          endpoint: `${options.method} ${request}`,
          status: `${response.status} ${response.statusText}`,
          body: response._data
        })
        if (response.status === 200) {
          refresh()
        }
      }
    })
  } catch (e) {
    console.error('Error updating order status:', e)
  }
}

async function markVolumeDelivered(volumeId) {
  try {
    await apiFetch(`/orders/${orderId.value}/volumes/${volumeId}/status`, {
      method: 'PATCH',
      body: { status: 'delivered' },
      onResponse({ request, response, options }) {
        messages.value.unshift({
          endpoint: `${options.method} ${request}`,
          status: `${response.status} ${response.statusText}`,
          body: response._data
        })
        if (response.status === 200) {
          refresh()
        }
      }
    })
  } catch (e) {
    console.error('Error updating volume status:', e)
  }
}
</script>