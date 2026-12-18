<script setup>
import SensorChart from '~/components/SensorChart.vue'
import { useAuthStore } from '~/stores/auth-store.js'
import { useApi } from '~/composables/useApi.js'

const route = useRoute()
const authStore = useAuthStore()
const { isManager } = storeToRefs(authStore)
const { apiFetch, extractApiError } = useApi()

const volumeCode = computed(() => route.params.code)

const sensorNames = {
  temperature: 'Temperatura',
  pressure: 'Pressão atmosférica',
  acceleration: 'Aceleração',
  gps: 'GPS'
}

// Obter os sensores associados ao volume
const {
  data: sensors,
  status: sensorsStatus,
  error: sensorsError,
  refresh: refreshSensors
} = await useAsyncData(
    () => `volume-sensors-${volumeCode.value}`,
    () => apiFetch(`/sensors/volume/${encodeURIComponent(volumeCode.value)}`),
    {
      default: () => [],
      watch: [volumeCode]
    }
)

const selectedCode = ref('')

// Selecionar automaticamente o primeiro sensor
watch(sensors, (newSensors) => {
  if (!newSensors?.some(sensor => sensor.id === selectedCode.value)) {
    selectedCode.value = newSensors?.[0]?.id ?? ''
  }
}, { immediate: true })

const selectedSensor = computed(() =>
    sensors.value?.find(sensor => sensor.id === selectedCode.value)
)

// Obter as leituras do sensor selecionado
const {
  data: readings,
  status: readingsStatus,
  error: readingsError,
  refresh: refreshReadings
} = await useAsyncData(
    () => `volume-history-${volumeCode.value}-${selectedCode.value}`,
    async () => {
      if (!selectedCode.value) return []
      return await apiFetch(`/sensors/${encodeURIComponent(selectedCode.value)}/readings`)
    },
    {
      default: () => [],
      watch: [volumeCode, selectedCode]
    }
)

const totalSensors = computed(() => sensors.value?.length ?? 0)
const activeSensors = computed(() => sensors.value?.filter(sensor => sensor.active).length ?? 0)
const totalReadings = computed(() => readings.value?.length ?? 0)
const lastReading = computed(() => readings.value?.[0] ?? null)

function formatDate(timestamp) {
  if (!timestamp) return '—'

  const date = timestamp.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(timestamp)
      ? timestamp
      : `${timestamp}Z`

  return new Date(date).toLocaleString('pt-PT')
}

function formatReading(reading) {
  if (
      reading.latitude != null &&
      reading.longitude != null
  ) {
    return `${reading.latitude}, ${reading.longitude}`
  }

  return `${reading.value ?? '—'} ${reading.unit ?? ''}`
}

async function refreshHistory() {
  await refreshSensors()

  if (selectedCode.value) {
    await refreshReadings()
  }
}
</script>

<template>
  <main class="container">

    <NuxtLink v-if="isManager" to="/sensors" class="back-button">
      ← Voltar à monitorização
    </NuxtLink>
    <NuxtLink v-else to="/orders" class="back-button">
      ← Voltar às encomendas
    </NuxtLink>

    <header class="header">

      <div>
        <h1>Histórico do Volume #{{ volumeCode }}</h1>

        <p>
          Consulta das leituras dos sensores da embalagem
        </p>
      </div>

      <button
          class="primary-button"
          :disabled="sensorsStatus === 'pending' ||
          readingsStatus === 'pending'"
          @click="refreshHistory"
      >
        Atualizar histórico
      </button>

    </header>

    <p v-if="sensorsStatus === 'pending'">
      A carregar sensores do volume...
    </p>

    <div v-else-if="sensorsError" class="error">
      {{ extractApiError(sensorsError, 'Erro ao carregar sensores do volume.') }}
    </div>

    <template v-else>

      <!-- Resumo do volume -->
      <div class="summary-grid">

        <article class="summary-card">
          <span>Total de sensores</span>
          <strong>{{ totalSensors }}</strong>
        </article>

        <article class="summary-card">
          <span>Sensores ativos</span>
          <strong class="green">
            {{ activeSensors }}
          </strong>
        </article>

        <article class="summary-card">
          <span>Sensores inativos</span>
          <strong class="orange">
            {{ totalSensors - activeSensors }}
          </strong>
        </article>

      </div>

      <p v-if="totalSensors === 0" class="empty">
        Este volume não tem sensores associados.
      </p>

      <template v-else>

        <!-- Seleção do sensor -->
        <section class="section-card">

          <h2>Sensores do volume</h2>

          <div class="sensor-list">

            <button
                v-for="sensor in sensors"
                :key="sensor.id"
                class="sensor-button"
                :class="{ selected: selectedCode === sensor.id }"
                @click="selectedCode = sensor.id"
            >

              <strong>{{ sensor.id }}</strong>

              <span>
                {{ sensorNames[sensor.type] || sensor.type }}
              </span>

              <small
                  :class="sensor.active
                  ? 'active-status'
                  : 'inactive-status'"
              >
                {{ sensor.active ? 'Ativo' : 'Inativo' }}
              </small>

            </button>

          </div>

        </section>

        <p v-if="readingsStatus === 'pending'">
          A carregar leituras...
        </p>

        <div v-else-if="readingsError" class="error">
          {{ extractApiError(readingsError, 'Erro ao carregar leituras do sensor.') }}
        </div>

        <template v-else-if="selectedSensor">

          <!-- Informação do sensor selecionado -->
          <section class="section-card">

            <h2>{{ selectedSensor.id }}</h2>

            <p class="subtitle">
              {{ sensorNames[selectedSensor.type] ||
            selectedSensor.type }}
            </p>

            <div class="summary-grid">

              <article class="summary-card">
                <span>Última leitura</span>

                <strong class="reading-value">
                  {{ lastReading
                    ? formatReading(lastReading)
                    : '—' }}
                </strong>
              </article>

              <article class="summary-card">
                <span>Total de leituras do sensor</span>
                <strong>{{ totalReadings }}</strong>
              </article>

              <article class="summary-card">
                <span>Última atualização</span>

                <strong class="date-value">
                  {{ lastReading
                    ? formatDate(lastReading.timestamp)
                    : '—' }}
                </strong>
              </article>

            </div>

          </section>

          <!-- Gráfico para sensores numéricos -->
          <SensorChart
              v-if="selectedSensor.type !== 'gps'"
              :readings="readings ?? []"
          />

          <!-- Última localização GPS -->
          <section
              v-else-if="lastReading?.latitude != null &&
              lastReading?.longitude != null"
              class="section-card"
          >

            <h2>Última localização GPS</h2>

            <p>
              Latitude: {{ lastReading.latitude }}
            </p>

            <p>
              Longitude: {{ lastReading.longitude }}
            </p>

            <a
                :href="`https://www.google.com/maps?q=${lastReading.latitude},${lastReading.longitude}`"
                target="_blank"
                rel="noopener noreferrer"
                class="map-button"
            >
              Ver localização no mapa
            </a>

          </section>

          <!-- Tabela de leituras -->
          <section class="section-card">

            <h2>Histórico de leituras</h2>

            <p v-if="totalReadings === 0" class="empty">
              Este sensor ainda não tem leituras registadas.
            </p>

            <div v-else class="table-wrapper">

              <table>

                <thead>
                <tr>
                  <th>ID</th>
                  <th>Sensor</th>
                  <th>Leitura</th>
                  <th>Data e hora</th>
                </tr>
                </thead>

                <tbody>

                <tr
                    v-for="reading in readings"
                    :key="reading.id"
                >

                  <td>{{ reading.id }}</td>

                  <td>{{ reading.sensorId }}</td>

                  <td class="table-value">
                    {{ formatReading(reading) }}
                  </td>

                  <td>
                    {{ formatDate(reading.timestamp) }}
                  </td>

                </tr>

                </tbody>

              </table>

            </div>

            <NuxtLink
                :to="`/sensors/${encodeURIComponent(selectedCode)}`"
                class="details-button"
            >
              Consultar página individual do sensor →
            </NuxtLink>

          </section>

        </template>

      </template>

    </template>

  </main>
</template>

<style scoped>
.container {
  max-width: 1200px;
  margin: 40px auto;
  padding: 24px;
  font-family: Arial, sans-serif;
  color: #1e293b;
}

.back-button {
  display: inline-block;
  color: #2563eb;
  text-decoration: none;
  font-weight: bold;
  margin-bottom: 24px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 32px;
}

.header h1 {
  font-size: 30px;
  margin-bottom: 8px;
}

.header p,
.subtitle {
  color: #64748b;
}

.primary-button {
  background: #2563eb;
  color: white;
  border: none;
  padding: 12px 20px;
  border-radius: 8px;
  cursor: pointer;
}

.primary-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.summary-grid {
  display: grid;
  grid-template-columns:
    repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 28px;
}

.summary-card {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 24px;
  box-shadow: 0 4px 12px #00000008;
}

.summary-card span {
  display: block;
  color: #64748b;
  margin-bottom: 12px;
}

.summary-card strong {
  display: block;
  font-size: 30px;
  color: #2563eb;
  overflow-wrap: anywhere;
}

.summary-card strong.green {
  color: #16a34a;
}

.summary-card strong.orange {
  color: #ea580c;
}

.summary-card strong.reading-value {
  font-size: 25px;
}

.summary-card strong.date-value {
  font-size: 18px;
}

.section-card {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 24px;
  margin-bottom: 28px;
  box-shadow: 0 4px 12px #00000008;
}

.section-card h2 {
  margin-top: 0;
}

.sensor-list {
  display: grid;
  grid-template-columns:
    repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px;
}

.sensor-button {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  padding: 20px;
  background: #f8fafc;
  border: 2px solid #e2e8f0;
  border-radius: 10px;
  cursor: pointer;
  text-align: left;
}

.sensor-button:hover {
  border-color: #93c5fd;
}

.sensor-button.selected {
  background: #eff6ff;
  border-color: #2563eb;
}

.sensor-button strong {
  font-size: 18px;
  color: #1e293b;
}

.sensor-button span {
  font-size: 14px;
  color: #64748b;
}

.active-status {
  background: #dcfce7;
  color: #15803d;
  padding: 5px 10px;
  border-radius: 20px;
}

.inactive-status {
  background: #fee2e2;
  color: #b91c1c;
  padding: 5px 10px;
  border-radius: 20px;
}

.table-wrapper {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 20px;
}

th {
  background: #f1f5f9;
  color: #475569;
  text-align: left;
}

th, td {
  padding: 16px;
  border-bottom: 1px solid #e2e8f0;
}

tbody tr:hover {
  background: #f8fafc;
}

.table-value {
  color: #2563eb;
  font-weight: bold;
}

.map-button,
.details-button {
  display: inline-block;
  background: #eff6ff;
  color: #2563eb;
  padding: 12px 20px;
  border-radius: 8px;
  text-decoration: none;
  font-weight: bold;
  margin-top: 20px;
}

.map-button:hover,
.details-button:hover {
  background: #dbeafe;
}

.empty {
  color: #64748b;
  padding: 20px 0;
}

.error {
  background: #fee2e2;
  color: #b91c1c;
  padding: 16px;
  border-radius: 8px;
}
</style>