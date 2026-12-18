<script setup>
import { useAuthStore } from '~/stores/auth-store.js'
import { useApi } from '~/composables/useApi.js'

const authStore = useAuthStore()
const { isManager, isClient } = storeToRefs(authStore)
const { apiFetch, extractApiError } = useApi()

const sensorNames = {
  temperature: 'Temperatura',
  pressure: 'Pressão atmosférica',
  acceleration: 'Aceleração',
  gps: 'GPS'
}

const unitByType = {
  temperature: 'Celsius',
  pressure: 'hPa',
  acceleration: 'g',
  gps: 'lat/lon'
}

const {
  data: sensorData,
  status: sensorsStatus,
  error: sensorsError,
  refresh: refreshSensors
} = await useAsyncData(
    'simulator-sensors',
    async () => {
      if (!isManager.value) return []
      return await apiFetch('/sensors', { redirectOn401: false })
    },
    {
      default: () => [],
      watch: [isManager]
    }
)

const sensors = computed(() => (sensorData.value ?? []).map(sensor => ({
  code: sensor.id,
  type: sensor.type,
  name: sensorNames[sensor.type] || sensor.type,
  unit: sensor.unit,
  active: sensor.active
})))

const useDropdown = computed(() => isManager.value && sensors.value.length > 0)

const mode = ref('manual')
const selectedCode = ref(sensors.value.find(sensor => sensor.active)?.code ?? sensors.value[0]?.code ?? '')
const manualSensorCode = ref('TEMP-001')
const manualSensorType = ref('temperature')

const selectedSensor = computed(() => {
  if (useDropdown.value) {
    return sensors.value.find(sensor => sensor.code === selectedCode.value) ?? null
  }
  return {
    code: manualSensorCode.value.trim(),
    type: manualSensorType.value,
    name: sensorNames[manualSensorType.value] || manualSensorType.value,
    unit: unitByType[manualSensorType.value] || '',
    active: true
  }
})

const value = ref(-18.5)
const latitude = ref(39.7436)
const longitude = ref(-8.8071)

const loading = ref(false)
const response = ref(null)
const error = ref('')

// Simulação automática
const running = ref(false)
const intervalSeconds = ref(5)
const accelerationThreshold = ref(3)

const totalSent = ref(0)
const totalRecorded = ref(0)
const totalAlerts = ref(0)
const totalIgnored = ref(0)
const totalBelowThreshold = ref(0)

let timer = null

watch(sensors, newSensors => {
  if (newSensors.length > 0 && !newSensors.some(sensor => sensor.code === selectedCode.value)) {
    stopSimulation()
    selectedCode.value = newSensors.find(sensor => sensor.active)?.code ?? newSensors[0]?.code ?? ''
  }
})

watch(
    () => `${selectedSensor.value?.code ?? ''}:${selectedSensor.value?.type ?? ''}`,
    () => {
      response.value = null
      error.value = ''

      if (!selectedSensor.value) return

      switch (selectedSensor.value.type) {
        case 'temperature':
          value.value = -18.5
          break
        case 'pressure':
          value.value = 1013.25
          break
        case 'acceleration':
          value.value = 5.0
          break
        case 'gps':
          latitude.value = 39.7436
          longitude.value = -8.8071
          break
      }
    },
    { immediate: true }
)

watch(mode, () => {
  stopSimulation()
  response.value = null
  error.value = ''
})

function randomNumber(min, max, decimals = 2) {
  return Number((Math.random() * (max - min) + min).toFixed(decimals))
}

function generateReading() {
  switch (selectedSensor.value.type) {
    case 'temperature':
      value.value = randomNumber(-25, -10)
      break
    case 'pressure':
      value.value = randomNumber(980, 1040)
      break
    case 'acceleration':
      value.value = randomNumber(0, 8)
      break
    case 'gps':
      latitude.value = randomNumber(39.70, 39.80, 6)
      longitude.value = randomNumber(-8.85, -8.75, 6)
      break
  }
}

async function sendReading() {
  if (loading.value || !selectedSensor.value || !selectedSensor.value.code) return

  loading.value = true
  response.value = null
  error.value = ''

  try {
    const body = selectedSensor.value.type === 'gps'
        ? { latitude: latitude.value, longitude: longitude.value }
        : { value: value.value, unit: selectedSensor.value.unit }

    totalSent.value++

    // EP07: envio público sem token (trocar /messages para /readings quando o Membro 3 renomear o endpoint)
    response.value = await apiFetch(
        `/sensors/${encodeURIComponent(selectedSensor.value.code)}/messages`,
        {
          method: 'POST',
          auth: false,
          redirectOn401: false,
          body
        }
    )

    if (response.value.status === 'recorded') {
      totalRecorded.value++
    }

    if (response.value.alertGenerated) {
      totalAlerts.value++
    }

    if (response.value.status === 'ignored') {
      totalIgnored.value++
      stopSimulation()
    }
  } catch (e) {
    error.value = extractApiError(e, 'Erro ao enviar a leitura.')
    stopSimulation()
  } finally {
    loading.value = false
  }
}

async function automaticReading() {
  if (!running.value || loading.value) return

  if (!selectedSensor.value || !selectedSensor.value.code) {
    stopSimulation()
    return
  }

  generateReading()

  if (
      selectedSensor.value.type === 'acceleration' &&
      value.value <= accelerationThreshold.value
  ) {
    totalBelowThreshold.value++
  } else {
    await sendReading()
  }

  if (running.value) {
    timer = setTimeout(automaticReading, intervalSeconds.value * 1000)
  }
}

function startSimulation() {
  if (running.value || loading.value || !selectedSensor.value || !selectedSensor.value.code) return

  if (
      !Number.isFinite(intervalSeconds.value) ||
      intervalSeconds.value < 1 ||
      intervalSeconds.value > 3600
  ) {
    error.value = 'O intervalo deve estar entre 1 e 3600 segundos.'
    return
  }

  if (
      selectedSensor.value.type === 'acceleration' &&
      (
          !Number.isFinite(accelerationThreshold.value) ||
          accelerationThreshold.value < 0 ||
          accelerationThreshold.value >= 8
      )
  ) {
    error.value = 'O limiar deve ser igual ou superior a 0 e inferior a 8 g.'
    return
  }

  if (!Object.hasOwn(sensorNames, selectedSensor.value.type)) {
    error.value = 'Tipo de sensor não suportado na simulação automática.'
    return
  }

  error.value = ''
  running.value = true

  automaticReading()
}

function stopSimulation() {
  running.value = false
  if (timer !== null) {
    clearTimeout(timer)
    timer = null
  }
}

function resetStatistics() {
  if (running.value || loading.value) return

  totalSent.value = 0
  totalRecorded.value = 0
  totalAlerts.value = 0
  totalIgnored.value = 0
  totalBelowThreshold.value = 0

  response.value = null
  error.value = ''
}

onBeforeUnmount(() => {
  stopSimulation()
})
</script>

<template>
  <main class="container">
    <NuxtLink v-if="isManager" to="/sensors" class="back-button">
      ← Voltar aos sensores
    </NuxtLink>
    <NuxtLink v-else to="/" class="back-button">
      ← Voltar ao início
    </NuxtLink>

    <header class="header">
      <h1>Simulador de Sensores</h1>
      <p>Simulação de mensagens IoT das embalagens inteligentes</p>
    </header>

    <div class="mode-buttons">
      <button
          :class="{ active: mode === 'manual' }"
          :disabled="running || loading"
          @click="mode = 'manual'"
      >
        Simulação manual
      </button>

      <button
          :class="{ active: mode === 'automatic' }"
          :disabled="running || loading"
          @click="mode = 'automatic'"
      >
        Simulação automática
      </button>
    </div>

    <p v-if="isManager && sensorsStatus === 'pending'">A carregar sensores...</p>

    <div v-else-if="isManager && sensorsError" class="error">
      <p>Não foi possível carregar os sensores: {{ extractApiError(sensorsError) }}</p>
      <button class="reset-button" @click="refreshSensors()">Tentar novamente</button>
    </div>

    <section v-else class="form-card">
      <h2>
        {{ mode === 'manual'
          ? 'Enviar nova leitura'
          : 'Configurar simulação automática' }}
      </h2>

      <form @submit.prevent="mode === 'manual' ? sendReading() : startSimulation()">
        <fieldset :disabled="running || loading">
          <template v-if="useDropdown">
            <div class="form-group">
              <label for="sensor">Selecionar sensor</label>
              <button type="button" class="reset-button" @click="refreshSensors()">Atualizar lista de sensores</button>

              <select id="sensor" v-model="selectedCode">
                <option
                    v-for="sensor in sensors"
                    :key="sensor.code"
                    :value="sensor.code"
                >
                  {{ sensor.code }} — {{ sensor.name }} {{ sensor.active ? '(Ativo)' : '(Inativo)' }}
                </option>
              </select>
            </div>
          </template>

          <template v-else>
            <div class="form-group">
              <label for="manualSensorCode">ID do sensor</label>
              <input
                  id="manualSensorCode"
                  v-model.trim="manualSensorCode"
                  type="text"
                  placeholder="Ex: TEMP-001"
                  required
              >
              <small>Modo autónomo (EP07): sem autenticação de utilizador.</small>
            </div>

            <div class="form-group">
              <label for="manualSensorType">Tipo de sensor</label>
              <select id="manualSensorType" v-model="manualSensorType">
                <option value="temperature">Temperatura</option>
                <option value="pressure">Pressão atmosférica</option>
                <option value="acceleration">Aceleração</option>
                <option value="gps">GPS</option>
              </select>
            </div>
          </template>

          <div v-if="selectedSensor" class="info-grid">
            <div class="info-box">
              <span>Tipo de sensor</span>
              <strong>{{ selectedSensor.name }}</strong>
            </div>

            <div class="info-box">
              <span>Unidade de medida</span>
              <strong>{{ selectedSensor.unit }}</strong>
            </div>
          </div>

          <template v-if="selectedSensor && mode === 'manual'">
            <template v-if="selectedSensor.type === 'gps'">
              <div class="form-group">
                <label for="latitude">Latitude</label>
                <input id="latitude" v-model.number="latitude" type="number" step="any" min="-90" max="90" required>
              </div>

              <div class="form-group">
                <label for="longitude">Longitude</label>
                <input id="longitude" v-model.number="longitude" type="number" step="any" min="-180" max="180" required>
              </div>
            </template>

            <div v-else class="form-group">
              <label for="value">Valor da leitura ({{ selectedSensor.unit }})</label>
              <input id="value" v-model.number="value" type="number" step="any" required>
            </div>
          </template>

          <template v-else-if="selectedSensor">
            <div class="form-group">
              <label for="interval">Intervalo entre leituras (segundos)</label>
              <input id="interval" v-model.number="intervalSeconds" type="number" min="1" max="3600" required>
            </div>

            <div v-if="selectedSensor.type === 'acceleration'" class="form-group">
              <label for="threshold">Limiar de aceleração (g)</label>
              <input
                  id="threshold"
                  v-model.number="accelerationThreshold"
                  type="number"
                  min="0"
                  max="7.99"
                  step="0.01"
                  required
              >
              <small>Apenas serão transmitidos valores superiores a este limiar.</small>
            </div>

            <div class="info-box">
              <span>Último valor simulado</span>
              <strong v-if="selectedSensor.type === 'gps'">{{ latitude }}, {{ longitude }}</strong>
              <strong v-else>{{ value }} {{ selectedSensor.unit }}</strong>
            </div>
          </template>
        </fieldset>

        <div class="action-buttons">
          <button
              v-if="mode === 'manual'"
              type="submit"
              class="primary-button"
              :disabled="loading || !selectedSensor?.code"
          >
            {{ loading ? 'A enviar...' : 'Enviar leitura' }}
          </button>

          <template v-else>
            <button
                type="submit"
                class="start-button"
                :disabled="running || loading || !selectedSensor?.code"
            >
              ▶ Iniciar simulação
            </button>

            <button
                type="button"
                class="stop-button"
                :disabled="!running"
                @click="stopSimulation"
            >
              ■ Parar simulação
            </button>
          </template>
        </div>
      </form>

      <div v-if="mode === 'automatic'" class="simulation-status">
        <span class="status-dot" :class="{ running: running }"></span>
        {{ running ? 'Simulação em execução' : 'Simulação parada' }}
      </div>
    </section>

    <section class="statistics">
      <div class="statistics-header">
        <h2>Estatísticas da simulação</h2>
        <button class="reset-button" :disabled="running || loading" @click="resetStatistics">
          Limpar contadores
        </button>
      </div>

      <div class="statistics-grid">
        <article class="stat-card"><span>Enviadas</span><strong>{{ totalSent }}</strong></article>
        <article class="stat-card"><span>Registadas</span><strong class="green">{{ totalRecorded }}</strong></article>
        <article class="stat-card"><span>Alertas gerados</span><strong class="orange">{{ totalAlerts }}</strong></article>
        <article class="stat-card"><span>Ignoradas</span><strong>{{ totalIgnored }}</strong></article>
        <article class="stat-card"><span>Abaixo do limiar</span><strong>{{ totalBelowThreshold }}</strong></article>
      </div>
    </section>

    <div v-if="error" class="error">
      <strong>Erro ao enviar a leitura</strong>
      <p>{{ error }}</p>
    </div>

    <section v-if="response" class="result" :class="{ ignored: response.status === 'ignored' }">
      <h2>
        {{ response.status === 'recorded' ? 'Leitura registada com sucesso!' : 'Leitura ignorada' }}
      </h2>
      <p>Sensor: {{ response.sensorId }}</p>
      <p>Estado: {{ response.status }}</p>
      <p>Data e hora: {{ new Date(response.timestamp).toLocaleString('pt-PT') }}</p>
      <p v-if="response.status === 'ignored'">
        O sensor encontra-se inativo.
        <span v-if="mode === 'automatic'">A simulação automática foi interrompida.</span>
      </p>
      <p v-if="response.alertGenerated" class="alert-message">
        Foi gerado automaticamente um alerta!
      </p>
      <NuxtLink
          v-if="isManager || isClient"
          :to="`/sensors/${response.sensorId}`"
          class="history-link"
      >
        Consultar histórico do sensor →
      </NuxtLink>
    </section>
  </main>
</template>