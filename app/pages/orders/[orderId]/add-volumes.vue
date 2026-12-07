<template>
  <div>
    <h2>Adicionar Volumes à Encomenda #{{ orderId }} (EP06)</h2>
    <nuxt-link :to="`/orders/${orderId}`">Voltar aos Detalhes da Encomenda</nuxt-link>
    <hr>

    <form @submit.prevent="submitVolumes">
      <div v-for="(vol, vIndex) in volumesForm.volumes" :key="vIndex" style="border: 1px solid #ccc; padding: 10px; margin-bottom: 10px;">
        <h4>Novo Volume #{{ vIndex + 1 }}</h4>
        <div>
          Volume ID:
          <input v-model.number="vol.volumeId" type="number" />
        </div>
        <div>
          Tipo de Embalagem (packageType):
          <input v-model.trim="vol.packageType" type="text" placeholder="Ex: Embalagem original" />
        </div>
        <div>
          Produtos (separados por vírgula):
          <input v-model="vol.productsText" type="text" placeholder="Ex: Aparelho de televisão modelo ABC" />
        </div>

        <h5>Sensores</h5>
        <div v-for="(sensor, sIndex) in vol.sensors" :key="sIndex" style="margin-left: 15px; margin-bottom: 5px;">
          Sensor ID: <input v-model.trim="sensor.id" type="text" placeholder="Ex: GPS-002" />
          Tipo:
          <select v-model="sensor.type">
            <option value="temperature">temperature</option>
            <option value="acceleration">acceleration</option>
            <option value="gps">gps</option>
          </select>
          <button type="button" v-if="vol.sensors.length > 1" @click="removeSensor(vIndex, sIndex)">Remover Sensor</button>
        </div>
        <button type="button" @click="addSensor(vIndex)">+ Adicionar Sensor</button>
        <button type="button" v-if="volumesForm.volumes.length > 1" @click="removeVolume(vIndex)">Remover Volume</button>
      </div>

      <button type="button" @click="addVolume">+ Adicionar Outro Volume</button>
      <br><br>
      <button type="submit" :disabled="isFormInvalid">ADICIONAR VOLUMES</button>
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

const route = useRoute()
const orderId = route.params.orderId
const config = useRuntimeConfig()
const api = config.public.apiBase

const authStore = useAuthStore()
const { token } = storeToRefs(authStore)

const messages = ref([])

const createEmptyVolume = () => ({
  volumeId: null,
  packageType: null,
  productsText: '',
  sensors: [{ id: null, type: 'gps' }]
})

const volumesForm = reactive({
  volumes: [createEmptyVolume()]
})

function addVolume() {
  volumesForm.volumes.push(createEmptyVolume())
}

function removeVolume(index) {
  volumesForm.volumes.splice(index, 1)
}

function addSensor(vIndex) {
  volumesForm.volumes[vIndex].sensors.push({ id: null, type: 'gps' })
}

function removeSensor(vIndex, sIndex) {
  volumesForm.volumes[vIndex].sensors.splice(sIndex, 1)
}

const isFormInvalid = computed(() => {
  for (const vol of volumesForm.volumes) {
    if (!vol.volumeId || !vol.packageType || !vol.productsText.trim()) return true
    for (const s of vol.sensors) {
      if (!s.id || !s.type) return true
    }
  }
  return false
})

async function submitVolumes() {
  const payload = {
    volumes: volumesForm.volumes.map(v => ({
      volumeId: v.volumeId,
      packageType: v.packageType,
      products: v.productsText.split(',').map(p => p.trim()).filter(Boolean),
      sensors: v.sensors.map(s => ({ id: s.id, type: s.type }))
    }))
  }

  try {
    await $fetch(`${api}/orders/${orderId}/volumes`, {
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
    console.error('Add volumes failed:', e)
  }
}
</script>