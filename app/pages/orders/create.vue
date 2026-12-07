<template>
  <div>
    <h2>Criar Nova Encomenda (EP01)</h2>
    <nuxt-link to="/orders">Voltar às Encomendas</nuxt-link>
    <hr>

    <form @submit.prevent="createOrder">
      <div>
        Order ID:
        <input v-model.number="orderForm.orderId" type="number" />
        <span v-if="orderIdError" class="error">ERROR: {{ orderIdError }}</span>
      </div>

      <div>
        Client ID:
        <input v-model.number="orderForm.clientId" type="number" />
        <span v-if="clientIdError" class="error">ERROR: {{ clientIdError }}</span>
      </div>

      <h3>Volumes</h3>
      <div v-for="(vol, vIndex) in orderForm.volumes" :key="vIndex" style="border: 1px solid #ccc; padding: 10px; margin-bottom: 10px;">
        <h4>Volume #{{ vIndex + 1 }}</h4>
        <div>
          Volume ID:
          <input v-model.number="vol.volumeId" type="number" />
        </div>
        <div>
          Tipo de Embalagem (packageType):
          <input v-model.trim="vol.packageType" type="text" placeholder="Ex: Caixa isotérmica" />
        </div>
        <div>
          Produtos (separados por vírgula):
          <input v-model="vol.productsText" type="text" placeholder="Ex: Gelado de morango XPTO" />
        </div>

        <h5>Sensores do Volume</h5>
        <div v-for="(sensor, sIndex) in vol.sensors" :key="sIndex" style="margin-left: 15px; margin-bottom: 5px;">
          Sensor ID: <input v-model.trim="sensor.id" type="text" placeholder="Ex: TEMP-001" />
          Tipo:
          <select v-model="sensor.type">
            <option value="temperature">temperature</option>
            <option value="acceleration">acceleration</option>
            <option value="gps">gps</option>
          </select>
          <button type="button" v-if="vol.sensors.length > 1" @click="removeSensor(vIndex, sIndex)">Remover Sensor</button>
        </div>
        <button type="button" @click="addSensor(vIndex)">+ Adicionar Sensor</button>
        <button type="button" v-if="orderForm.volumes.length > 1" @click="removeVolume(vIndex)">Remover Volume</button>
      </div>

      <button type="button" @click="addVolume">+ Adicionar Volume</button>
      <br><br>
      <button type="reset" @click="resetForm">RESET</button>
      <button type="submit" :disabled="isFormInvalid">CRIAR ENCOMENDA</button>
    </form>

    <hr>
    <div v-if="messages.length > 0">
      <h3>Messages</h3>
      <pre>{{ messages }}</pre>
    </div>
  </div>
</template>

<script setup>
import { useAuthStore } from "~/stores/auth-store.js"

const config = useRuntimeConfig()
const api = config.public.apiBase
const authStore = useAuthStore()
const { token } = storeToRefs(authStore)

const messages = ref([])

const createEmptyVolume = () => ({
  volumeId: null,
  packageType: null,
  productsText: '',
  sensors: [{ id: null, type: 'temperature' }]
})

const orderForm = reactive({
  orderId: null,
  clientId: null,
  volumes: [createEmptyVolume()]
})

function addVolume() {
  orderForm.volumes.push(createEmptyVolume())
}

function removeVolume(index) {
  orderForm.volumes.splice(index, 1)
}

function addSensor(volumeIndex) {
  orderForm.volumes[volumeIndex].sensors.push({ id: null, type: 'temperature' })
}

function removeSensor(volumeIndex, sensorIndex) {
  orderForm.volumes[volumeIndex].sensors.splice(sensorIndex, 1)
}

function resetForm() {
  orderForm.orderId = null
  orderForm.clientId = null
  orderForm.volumes = [createEmptyVolume()]
  messages.value = []
}

// Regras de validação (padrão Ficha 6)
const orderIdError = computed(() => {
  if (orderForm.orderId === null) return null
  if (!orderForm.orderId || orderForm.orderId <= 0) return 'orderId is required and must be positive'
  return null
})

const clientIdError = computed(() => {
  if (orderForm.clientId === null) return null
  if (!orderForm.clientId || orderForm.clientId <= 0) return 'clientId is required and must be positive'
  return null
})

const isFormInvalid = computed(() => {
  if (!orderForm.orderId || !orderForm.clientId) return true
  if (orderIdError.value || clientIdError.value) return true

  for (const vol of orderForm.volumes) {
    if (!vol.volumeId || !vol.packageType || !vol.productsText.trim()) return true
    for (const s of vol.sensors) {
      if (!s.id || !s.type) return true
    }
  }
  return false
})

async function createOrder() {
  const payload = {
    orderId: orderForm.orderId,
    clientId: orderForm.clientId,
    volumes: orderForm.volumes.map(v => ({
      volumeId: v.volumeId,
      packageType: v.packageType,
      products: v.productsText.split(',').map(p => p.trim()).filter(Boolean),
      sensors: v.sensors.map(s => ({ id: s.id, type: s.type }))
    }))
  }

  try {
    await $fetch(`${api}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token.value ? { Authorization: `Bearer ${token.value}` } : {})
      },
      body: payload,
      onResponse({ request, response, options }) {
        messages.value.unshift({
          endpoint: `${options.method} ${request}`,
          status: `${response.status} ${response.statusText}`,
          body: response._data
        })
      }
    })
  } catch (e) {
    console.error('Create order failed:', e)
  }
}
</script>

<style scoped>
.error {
  color: red;
}
</style>