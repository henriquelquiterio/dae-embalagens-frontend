<script setup>
const config = useRuntimeConfig()

const sensorNames = {
  temperature: 'Temperatura',
  pressure: 'Pressão atmosférica',
  acceleration: 'Aceleração',
  gps: 'GPS'
}

const { data: sensorData, status: sensorsStatus, error: sensorsError, refresh: refreshSensors } = await useFetch(
    `${config.public.apiBase}/sensors`,
    { default: () => [] }
)

const sensors = computed(() => (sensorData.value ?? []).map(sensor => ({
  code: sensor.id,
  type: sensor.type,
  name: sensorNames[sensor.type] || sensor.type,
  unit: sensor.unit,
  active: sensor.active
})))

const mode = ref('manual')
const selectedCode = ref(sensors.value.find(sensor => sensor.active)?.code ?? sensors.value[0]?.code ?? '')
const selectedSensor = computed(() => sensors.value.find(sensor => sensor.code === selectedCode.value))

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
  if (!newSensors.some(sensor => sensor.code === selectedCode.value)) {
    stopSimulation()
    selectedCode.value = newSensors.find(sensor => sensor.active)?.code ?? newSensors[0]?.code ?? ''
  }
})

watch(selectedCode, () => {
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
}, { immediate: true })

watch(mode, () => {
  stopSimulation()
  response.value = null
  error.value = ''
})

// Gerar um número aleatório
function randomNumber(min, max, decimals = 2) {
  return Number(
      (Math.random() * (max - min) + min).toFixed(decimals)
  )
}

// Gerar valores consoante o tipo de sensor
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
      latitude.value = randomNumber(
          39.70, 39.80, 6
      )

      longitude.value = randomNumber(
          -8.85, -8.75, 6
      )
      break
  }
}

// Enviar leitura para o backend
async function sendReading() {

  if (loading.value || !selectedSensor.value) return

  loading.value = true
  response.value = null
  error.value = ''

  try {

    let body

    if (selectedSensor.value.type === 'gps') {

      body = {
        latitude: latitude.value,
        longitude: longitude.value
      }

    } else {

      body = {
        value: value.value,
        unit: selectedSensor.value.unit
      }

    }

    totalSent.value++

    response.value = await $fetch(
        `${config.public.apiBase}/sensors/${encodeURIComponent(selectedCode.value)}/messages`,
        {
          method: 'POST',
          body: body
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

    error.value =
        e.data?.error ||
        e.message ||
        'Erro ao enviar a leitura.'

    stopSimulation()

  } finally {

    loading.value = false

  }
}

// Executar uma leitura automática
async function automaticReading() {

  if (!running.value || loading.value) return

  if (!selectedSensor.value) {
    stopSimulation()
    return
  }

  generateReading()

  // Sensores de aceleração só transmitem
  // quando ultrapassam o limiar configurado
  if (
      selectedSensor.value.type === 'acceleration' &&
      value.value <= accelerationThreshold.value
  ) {

    totalBelowThreshold.value++

  } else {

    await sendReading()

  }

  if (running.value) {
    timer = setTimeout(
        automaticReading,
        intervalSeconds.value * 1000
    )
  }
}

// Iniciar simulação automática
function startSimulation() {

  if (running.value || loading.value || !selectedSensor.value) return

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

// Parar simulação
function stopSimulation() {

  running.value = false

  if (timer !== null) {
    clearTimeout(timer)
    timer = null
  }
}

// Limpar contadores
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

// Parar a simulação ao sair da página
onBeforeUnmount(() => {
  stopSimulation()
})
</script>

<template>
  <main class="container">

    <NuxtLink to="/sensors" class="back-button">
      ← Voltar aos sensores
    </NuxtLink>

    <header class="header">
      <h1>Simulador de Sensores</h1>
      <p>Simulação de mensagens IoT das embalagens inteligentes</p>
    </header>

    <!-- Modo de simulação -->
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

    <p v-if="sensorsStatus === 'pending'">A carregar sensores...</p>

    <div v-else-if="sensorsError" class="error">
      <p>Não foi possível carregar os sensores.</p>
      <button class="reset-button" @click="refreshSensors()">Tentar novamente</button>
    </div>

    <p v-else-if="!selectedSensor">Não existem sensores disponíveis.</p>

    <section v-else class="form-card">

      <h2>
        {{ mode === 'manual'
          ? 'Enviar nova leitura'
          : 'Configurar simulação automática' }}
      </h2>

      <form @submit.prevent="mode === 'manual'
        ? sendReading()
        : startSimulation()">

        <fieldset :disabled="running || loading">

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

          <div class="info-grid">

            <div class="info-box">
              <span>Tipo de sensor</span>
              <strong>{{ selectedSensor.name }}</strong>
            </div>

            <div class="info-box">
              <span>Unidade de medida</span>
              <strong>{{ selectedSensor.unit }}</strong>
            </div>

          </div>

          <!-- Modo manual -->
          <template v-if="mode === 'manual'">

            <template v-if="selectedSensor.type === 'gps'">

              <div class="form-group">
                <label for="latitude">Latitude</label>

                <input
                    id="latitude"
                    v-model.number="latitude"
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    required
                >
              </div>

              <div class="form-group">
                <label for="longitude">Longitude</label>

                <input
                    id="longitude"
                    v-model.number="longitude"
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    required
                >
              </div>

            </template>

            <div v-else class="form-group">

              <label for="value">
                Valor da leitura ({{ selectedSensor.unit }})
              </label>

              <input
                  id="value"
                  v-model.number="value"
                  type="number"
                  step="any"
                  required
              >

            </div>

          </template>

          <!-- Modo automático -->
          <template v-else>

            <div class="form-group">
              <label for="interval">
                Intervalo entre leituras (segundos)
              </label>

              <input
                  id="interval"
                  v-model.number="intervalSeconds"
                  type="number"
                  min="1"
                  max="3600"
                  required
              >
            </div>

            <div
                v-if="selectedSensor.type === 'acceleration'"
                class="form-group"
            >
              <label for="threshold">
                Limiar de aceleração (g)
              </label>

              <input
                  id="threshold"
                  v-model.number="accelerationThreshold"
                  type="number"
                  min="0"
                  max="7.99"
                  step="0.01"
                  required
              >

              <small>
                Apenas serão transmitidos valores
                superiores a este limiar.
              </small>
            </div>

            <div class="info-box">
              <span>Último valor simulado</span>

              <strong v-if="selectedSensor.type === 'gps'">
                {{ latitude }}, {{ longitude }}
              </strong>

              <strong v-else>
                {{ value }} {{ selectedSensor.unit }}
              </strong>
            </div>

          </template>

        </fieldset>

        <div class="action-buttons">

          <button
              v-if="mode === 'manual'"
              type="submit"
              class="primary-button"
              :disabled="loading"
          >
            {{ loading ? 'A enviar...' : 'Enviar leitura' }}
          </button>

          <template v-else>

            <button
                type="submit"
                class="start-button"
                :disabled="running || loading"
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

      <div
          v-if="mode === 'automatic'"
          class="simulation-status"
      >
        <span
            class="status-dot"
            :class="{ running: running }"
        ></span>

        {{ running
          ? 'Simulação em execução'
          : 'Simulação parada' }}
      </div>

    </section>

    <!-- Estatísticas -->
    <section class="statistics">

      <div class="statistics-header">
        <h2>Estatísticas da simulação</h2>

        <button
            class="reset-button"
            :disabled="running || loading"
            @click="resetStatistics"
        >
          Limpar contadores
        </button>
      </div>

      <div class="statistics-grid">

        <article class="stat-card">
          <span>Enviadas</span>
          <strong>{{ totalSent }}</strong>
        </article>

        <article class="stat-card">
          <span>Registadas</span>
          <strong class="green">
            {{ totalRecorded }}
          </strong>
        </article>

        <article class="stat-card">
          <span>Alertas gerados</span>
          <strong class="orange">
            {{ totalAlerts }}
          </strong>
        </article>

        <article class="stat-card">
          <span>Ignoradas</span>
          <strong>{{ totalIgnored }}</strong>
        </article>

        <article class="stat-card">
          <span>Abaixo do limiar</span>
          <strong>{{ totalBelowThreshold }}</strong>
        </article>

      </div>

    </section>

    <!-- Erros -->
    <div v-if="error" class="error">
      <strong>Erro ao enviar a leitura</strong>
      <p>{{ error }}</p>
    </div>

    <!-- Resposta do backend -->
    <section
        v-if="response"
        class="result"
        :class="{ ignored: response.status === 'ignored' }"
    >

      <h2>
        {{ response.status === 'recorded'
          ? 'Leitura registada com sucesso!'
          : 'Leitura ignorada' }}
      </h2>

      <p>Sensor: {{ response.sensorId }}</p>

      <p>Estado: {{ response.status }}</p>

      <p>
        Data e hora:
        {{ new Date(response.timestamp).toLocaleString('pt-PT') }}
      </p>

      <p v-if="response.status === 'ignored'">
        O sensor encontra-se inativo.
        <span v-if="mode === 'automatic'">A simulação automática foi interrompida.</span>
      </p>

      <p
          v-if="response.alertGenerated"
          class="alert-message"
      >
        Foi gerado automaticamente um alerta!
      </p>

      <NuxtLink
          :to="`/sensors/${response.sensorId}`"
          class="history-link"
      >
        Consultar histórico do sensor →
      </NuxtLink>

    </section>

  </main>
</template>

<style scoped>
.container {
  max-width: 1000px;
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
  margin-bottom: 32px;
}

.header h1 {
  font-size: 30px;
  margin-bottom: 8px;
}

.header p {
  color: #64748b;
}

.mode-buttons {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 24px;
}

.mode-buttons button {
  background: #f1f5f9;
  color: #1e293b;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px 20px;
  cursor: pointer;
}

.mode-buttons button.active {
  background: #2563eb;
  color: white;
  border-color: #2563eb;
}

.form-card {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 28px;
  box-shadow: 0 4px 12px #00000008;
}

.form-card h2 {
  margin-top: 0;
  margin-bottom: 25px;
}

fieldset {
  border: none;
  padding: 0;
  margin: 0;
  min-width: 0;
}

.form-group {
  margin-bottom: 22px;
}

.form-group label {
  display: block;
  font-weight: bold;
  margin-bottom: 10px;
}

.form-group input,
.form-group select {
  width: 100%;
  box-sizing: border-box;
  padding: 13px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: white;
  color: #1e293b;
  font-size: 15px;
}

.form-group input:focus,
.form-group select:focus {
  outline: 2px solid #2563eb;
}

.form-group small {
  display: block;
  color: #64748b;
  margin-top: 8px;
}

.info-grid {
  display: grid;
  grid-template-columns:
    repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

.info-box {
  background: #f1f5f9;
  padding: 18px;
  border-radius: 10px;
}

.info-box span {
  display: block;
  color: #64748b;
  font-size: 13px;
  margin-bottom: 8px;
}

.action-buttons {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 24px;
}

.primary-button,
.start-button,
.stop-button {
  flex: 1;
  border: none;
  border-radius: 8px;
  padding: 14px 20px;
  font-size: 15px;
  font-weight: bold;
  color: white;
  cursor: pointer;
}

.primary-button {
  background: #2563eb;
}

.start-button {
  background: #16a34a;
}

.stop-button {
  background: #dc2626;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.simulation-status {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 24px;
  font-weight: bold;
}

.status-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #94a3b8;
}

.status-dot.running {
  background: #16a34a;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }

  50% {
    opacity: 0.3;
  }
}

.statistics {
  margin-top: 32px;
}

.statistics-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.statistics-grid {
  display: grid;
  grid-template-columns:
    repeat(auto-fit, minmax(140px, 1fr));
  gap: 16px;
}

.stat-card {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: white;
  padding: 20px;
}

.stat-card span {
  display: block;
  color: #64748b;
  font-size: 14px;
  margin-bottom: 12px;
}

.stat-card strong {
  font-size: 32px;
  color: #2563eb;
}

.stat-card strong.green {
  color: #16a34a;
}

.stat-card strong.orange {
  color: #ea580c;
}

.reset-button {
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px 15px;
  cursor: pointer;
}

.result {
  margin-top: 24px;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  color: #166534;
  border-radius: 12px;
  padding: 24px;
}

.result h2 {
  margin-top: 0;
}

.ignored {
  background: #fff7ed;
  border-color: #fed7aa;
  color: #9a3412;
}

.alert-message {
  background: #ffedd5;
  color: #c2410c;
  padding: 12px;
  border-radius: 8px;
  font-weight: bold;
}

.error {
  margin-top: 24px;
  background: #fee2e2;
  color: #b91c1c;
  padding: 20px;
  border-radius: 10px;
}

.history-link {
  display: inline-block;
  color: #2563eb;
  font-weight: bold;
  text-decoration: none;
  margin-top: 12px;
}
</style>
