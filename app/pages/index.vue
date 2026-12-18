<template>
  <div>
    <h1>Plataforma de Monitorização de Embalagens Inteligentes</h1>

    <template v-if="!isAuthenticated">
      <p>Efetua login para aceder às funcionalidades do teu perfil.</p>
      <p>
        <nuxt-link to="/auth/login">Ir para Login</nuxt-link>
        |
        <nuxt-link to="/sensors/simulate">Simulador de Sensores</nuxt-link>
      </p>
    </template>

    <template v-else>
      <p v-if="user">
        Sessão iniciada como <strong>{{ user.name }}</strong> ({{ user.role }}).
      </p>
      <ul>
        <li v-if="isLogisticsOperator">
          <nuxt-link to="/orders/create">Registar encomenda (EP03)</nuxt-link>
        </li>
        <li v-if="isManager || isClient">
          <nuxt-link to="/orders">
            {{ isClient ? 'Ver as minhas encomendas' : 'Ver todas as encomendas' }}
          </nuxt-link>
        </li>
        <li v-if="isManager">
          <nuxt-link to="/sensors">Ver todos os sensores</nuxt-link>
        </li>
        <li>
          <nuxt-link to="/sensors/simulate">Simulador de sensores (EP07)</nuxt-link>
        </li>
      </ul>
    </template>
  </div>
</template>

<script setup>
import { useAuthStore } from '~/stores/auth-store.js'

const authStore = useAuthStore()
const { user, isAuthenticated, isClient, isManager, isLogisticsOperator } = storeToRefs(authStore)
</script>