<script setup>
import SensorChart from '~/components/SensorChart.vue'
import { useAuthStore } from '~/stores/auth-store.js'
import { useApi } from '~/composables/useApi.js'

const route = useRoute()
const authStore = useAuthStore()
const { isManager } = storeToRefs(authStore)
const { apiFetch, extractApiError } = useApi()

const code = computed(() => route.params.code)

const { data: readings, status, error, refresh } = await useAsyncData(
    () => `sensor-readings-${code.value}`,
    () => apiFetch(`/sensors/${encodeURIComponent(code.value)}/readings`),
    {
      default: () => [],
      watch: [code]
    }
)

const lastReading = computed(() => readings.value?.[0] ?? null)
const totalReadings = computed(() => readings.value?.length ?? 0)

function formatDate(timestamp) {
  if (!timestamp) return '—'

  const date = timestamp.endsWith('Z') ||
  /[+-]\d{2}:\d{2}$/.test(timestamp)
      ? timestamp
      : `${timestamp}Z`

  return new Date(date).toLocaleString('pt-PT')
}

function formatReading(reading) {
  if (reading.latitude != null && reading.longitude != null) {
    return `${reading.latitude}, ${reading.longitude}`
  }

  return `${reading.value ?? '—'} ${reading.unit ?? ''}`
}
</script>

<template>
  <main class="container">

    <NuxtLink v-if="isManager" to="/sensors" class="back-button">
      ← Voltar aos sensores
    </NuxtLink>
    <NuxtLink v-else to="/orders" class="back-button">
      ← Voltar às encomendas
    </NuxtLink>

    <header class="header">
      <div>
        <h1>Sensor {{ code }}</h1>
        <p>Histórico de leituras registadas</p>
      </div>

      <button
          class="primary-button"
          :disabled="status === 'pending'"
          @click="refresh()"
      >
        Atualizar histórico
      </button>
    </header>

    <p v-if="status === 'pending'">
      A carregar leituras...
    </p>

    <div v-else-if="error" class="error">
      {{ extractApiError(error, 'Erro ao carregar leituras do sensor.') }}
    </div>

    <template v-else>

      <!-- Resumo das leituras -->
      <div class="summary-grid">

        <article class="summary-card">
          <p>Última leitura</p>

          <h2>
            {{ lastReading ? formatReading(lastReading) : '—' }}
          </h2>
        </article>

        <article class="summary-card">
          <p>Total de leituras</p>
          <h2>{{ totalReadings }}</h2>
        </article>

        <article class="summary-card">
          <p>Última atualização</p>

          <h3>
            {{ lastReading ? formatDate(lastReading.timestamp) : '—' }}
          </h3>
        </article>

      </div>

      <!-- Gráfico de evolução das leituras -->
      <SensorChart :readings="readings ?? []" />

      <!-- Tabela do histórico -->
      <section class="history">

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

              <td class="value">
                {{ formatReading(reading) }}
              </td>

              <td>
                {{ formatDate(reading.timestamp) }}
              </td>
            </tr>
            </tbody>
          </table>

        </div>

      </section>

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

.header p {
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

.primary-button:hover {
  background: #1d4ed8;
}

.primary-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.summary-card {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 24px;
  box-shadow: 0 4px 12px #00000008;
}

.summary-card p {
  color: #64748b;
  margin-top: 0;
}

.summary-card h2 {
  color: #2563eb;
  font-size: 30px;
  margin-bottom: 0;
  overflow-wrap: anywhere;
}

.summary-card h3 {
  font-size: 18px;
}

.history {
  background: white;
  padding: 24px;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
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

.value {
  color: #2563eb;
  font-weight: bold;
}

.empty {
  color: #64748b;
  padding: 20px 0;
}

.error {
  background: #fee2e2;
  color: #b91c1c;
  border-radius: 8px;
  padding: 16px;
}
</style>