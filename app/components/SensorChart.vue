
<script setup>
import { Line } from 'vue-chartjs'

import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  CategoryScale,
  Filler
} from 'chart.js'

ChartJS.register(
    Title,
    Tooltip,
    Legend,
    LineElement,
    LinearScale,
    PointElement,
    CategoryScale,
    Filler
)

const props = defineProps({
  readings: {
    type: Array,
    required: true
  }
})

const sortedReadings = computed(() => {
  return [...props.readings]
      .reverse()
      .filter(reading => reading.value != null)
})

const chartData = computed(() => ({
  labels: sortedReadings.value.map(reading => {
    const timestamp = reading.timestamp

    const date = timestamp.endsWith('Z') ||
    /[+-]\d{2}:\d{2}$/.test(timestamp)
        ? timestamp
        : `${timestamp}Z`

    return new Date(date).toLocaleString('pt-PT')
  }),

  datasets: [
    {
      label: `Leitura (${sortedReadings.value[0]?.unit || ''})`,
      data: sortedReadings.value.map(reading => reading.value),
      borderColor: '#2563eb',
      backgroundColor: 'rgba(37, 99, 235, 0.1)',
      pointBackgroundColor: '#2563eb',
      pointRadius: 4,
      borderWidth: 3,
      tension: 0.3,
      fill: true
    }
  ]
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,

  plugins: {
    legend: {
      display: true
    }
  },

  scales: {
    y: {
      beginAtZero: false
    }
  }
}
</script>

<template>
  <section class="chart-card">

    <h2>Evolução das leituras</h2>

    <p class="subtitle">
      Variação dos valores registados pelo sensor
    </p>

    <div v-if="sortedReadings.length > 0" class="chart">
      <ClientOnly>
        <Line
            :data="chartData"
            :options="chartOptions"
        />
      </ClientOnly>
    </div>

    <p v-else class="empty">
      Não existem leituras numéricas para apresentar.
    </p>

  </section>
</template>

<style scoped>
.chart-card {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 24px;
  margin-bottom: 32px;
  box-shadow: 0 4px 12px #00000008;
}

.chart-card h2 {
  margin-top: 0;
  color: #1e293b;
}

.subtitle {
  color: #64748b;
  margin-bottom: 24px;
}

.chart {
  height: 350px;
  position: relative;
}

.empty {
  color: #64748b;
  padding: 20px 0;
}
</style>
