<script setup>
import { useApi } from '~/composables/useApi.js'

const { apiFetch, extractApiError } = useApi()

const sensorTypes = [
  { type: 'temperature', name: 'Temperatura', icon: '🌡️' },
  { type: 'pressure', name: 'Pressão atmosférica', icon: '⏲️' },
  { type: 'acceleration', name: 'Aceleração', icon: '📈' },
  { type: 'gps', name: 'GPS', icon: '📍' }
]

const selectedType = ref('temperature')

const { data: sensors, status, error, refresh } = await useAsyncData(
    () => `active-sensors-${selectedType.value}`,
    () => apiFetch(`/sensors/active/readings/${selectedType.value}`),
    {
      default: () => [],
      watch: [selectedType]
    }
)

function formatDate(timestamp) {
  if (!timestamp) return '—'

  return new Date(timestamp).toLocaleString('pt-PT')
}

function formatCoordinate(value) {
  if (value == null) return '—'

  return Number(value).toFixed(6)
}
</script>

<template>
  <main class="container">

    <header class="header">
      <div>
        <h1>Monitorização de Sensores</h1>
        <p>Acompanhamento de embalagens inteligentes</p>
      </div>

      <div class="header-actions">

        <NuxtLink
            to="/sensors/simulate"
            class="simulate-button"
        >
          Simular sensores
        </NuxtLink>

        <button
            class="refresh-button"
            :disabled="status === 'pending'"
            @click="refresh()"
        >
          Atualizar leituras
        </button>

      </div>
    </header>

    <!-- Filtros por tipo de sensor -->
    <div class="filters">
      <button
          v-for="item in sensorTypes"
          :key="item.type"
          :class="{ active: selectedType === item.type }"
          @click="selectedType = item.type"
      >
        {{ item.icon }} {{ item.name }}
      </button>
    </div>

    <p v-if="status === 'pending'">
      A carregar sensores...
    </p>

    <div v-else-if="error" class="error">
      Erro ao consultar os sensores:
      {{ extractApiError(error, 'Erro ao consultar os sensores.') }}
    </div>

    <p v-else-if="!sensors?.length">
      Não existem sensores ativos deste tipo com leituras.
    </p>

    <div v-else class="sensor-grid">

      <article
          v-for="sensor in sensors"
          :key="sensor.sensorId"
          class="sensor-card"
      >

        <div class="card-header">
          <h2>{{ sensor.sensorId }}</h2>
          <span class="badge">Ativo</span>
        </div>

        <!-- Sensores GPS -->
        <template v-if="selectedType === 'gps'">

          <p class="reading-label">
            Última localização registada
          </p>

          <div class="gps-grid">

            <div class="coordinate-box">
              <span>Latitude</span>

              <strong>
                {{ formatCoordinate(sensor.latitude) }}
              </strong>
            </div>

            <div class="coordinate-box">
              <span>Longitude</span>

              <strong>
                {{ formatCoordinate(sensor.longitude) }}
              </strong>
            </div>

          </div>

          <a
              v-if="sensor.latitude != null && sensor.longitude != null"
              :href="`https://www.google.com/maps?q=${sensor.latitude},${sensor.longitude}`"
              target="_blank"
              rel="noopener noreferrer"
              class="map-button"
          >
            📍 Ver localização no mapa
          </a>

        </template>

        <!-- Sensores numéricos -->
        <template v-else>

          <p class="reading-label">Última leitura</p>

          <div class="reading">
            {{ sensor.lastReading ?? '—' }}
            <span>{{ sensor.unit }}</span>
          </div>

        </template>

        <hr>

        <p>Encomenda: #{{ sensor.orderId }}</p>
        <p>Volume: #{{ sensor.volumeId }}</p>

        <p class="timestamp">
          {{ formatDate(sensor.timestamp) }}
        </p>

        <!-- Botões de consulta do histórico -->
        <div class="card-actions">

          <NuxtLink
              :to="`/sensors/${encodeURIComponent(sensor.sensorId)}`"
              class="details-button"
          >
            Histórico do sensor
          </NuxtLink>

          <NuxtLink
              v-if="sensor.volumeId != null"
              :to="`/volumes/${encodeURIComponent(sensor.volumeId)}/history`"
              class="volume-button"
          >
            Histórico do volume
          </NuxtLink>

        </div>

      </article>

    </div>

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

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 32px;
}

.header h1 {
  margin-bottom: 8px;
  font-size: 30px;
}

.header p {
  color: #64748b;
}

/* Botões do cabeçalho */

.header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.simulate-button {
  background: #16a34a;
  color: white;
  padding: 12px 20px;
  border-radius: 8px;
  text-decoration: none;
  font-size: 14px;
  font-weight: bold;
  transition: background 0.2s;
}

.simulate-button:hover {
  background: #15803d;
}

.refresh-button {
  background: #2563eb;
  color: white;
  border: none;
  padding: 12px 20px;
  border-radius: 8px;
  cursor: pointer;
}

.refresh-button:hover {
  background: #1d4ed8;
}

.refresh-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Filtros */

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 30px;
}

.filters button {
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px 20px;
  cursor: pointer;
}

.filters button.active {
  background: #2563eb;
  color: white;
  border-color: #2563eb;
}

/* Cartões dos sensores */

.sensor-grid {
  display: grid;
  grid-template-columns:
    repeat(auto-fit, minmax(260px, 1fr));
  gap: 24px;
}

.sensor-card {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 24px;
  box-shadow: 0 4px 12px #00000008;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header h2 {
  font-size: 20px;
}

.badge {
  background: #dcfce7;
  color: #15803d;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 13px;
}

.reading-label {
  color: #64748b;
}

.reading {
  font-size: 36px;
  font-weight: bold;
  color: #2563eb;
  margin: 15px 0;
}

.reading span {
  font-size: 16px;
}

/* Coordenadas GPS */

.gps-grid {
  display: grid;
  grid-template-columns:
    repeat(auto-fit, minmax(110px, 1fr));
  gap: 12px;
  margin: 18px 0;
}

.coordinate-box {
  background: #f1f5f9;
  padding: 16px;
  border-radius: 10px;
}

.coordinate-box span {
  display: block;
  font-size: 13px;
  color: #64748b;
  margin-bottom: 10px;
}

.coordinate-box strong {
  font-size: 20px;
  color: #2563eb;
  overflow-wrap: anywhere;
}

.map-button {
  display: block;
  padding: 12px;
  border-radius: 8px;
  background: #dcfce7;
  color: #15803d;
  text-decoration: none;
  text-align: center;
  font-size: 14px;
  font-weight: bold;
}

.map-button:hover {
  background: #bbf7d0;
}

/* Informações adicionais */

hr {
  border: none;
  border-top: 1px solid #e2e8f0;
  margin: 20px 0;
}

.timestamp {
  color: #64748b;
  font-size: 13px;
}

/* Botões de histórico */

.card-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 20px;
}

.details-button {
  display: block;
  background: #f1f5f9;
  color: #2563eb;
  padding: 12px;
  border-radius: 8px;
  text-decoration: none;
  text-align: center;
  font-weight: bold;
}

.details-button:hover {
  background: #dbeafe;
}

.volume-button {
  display: block;
  background: #2563eb;
  color: white;
  padding: 12px;
  border-radius: 8px;
  text-decoration: none;
  text-align: center;
  font-weight: bold;
}

.volume-button:hover {
  background: #1d4ed8;
}

/* Mensagens de erro */

.error {
  color: #b91c1c;
  background: #fee2e2;
  padding: 15px;
  border-radius: 8px;
}
</style>