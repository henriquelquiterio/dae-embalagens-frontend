<template>
  <h1>Login</h1>

  <form @submit.prevent="handleLogin">
    <div>
      <label for="username">Username:</label>
      <input
          id="username"
          v-model.trim="loginFormData.username"
          type="text"
          autocomplete="username"
      />
    </div>

    <div>
      <label for="password">Password:</label>
      <input
          id="password"
          v-model.trim="loginFormData.password"
          type="password"
          autocomplete="current-password"
      />
    </div>

    <p v-if="errorMessage" role="alert" style="color: #b91c1c;">
      {{ errorMessage }}
    </p>

    <div>
      <button type="submit" :disabled="isFormInvalid || isLoading">
        {{ isLoading ? 'A entrar...' : 'LOGIN' }}
      </button>
      <button type="reset" :disabled="isLoading" @click="reset">
        RESET
      </button>
    </div>
  </form>
</template>

<script setup>
import { useAuthStore } from '~/stores/auth-store.js'
import { extractApiError } from '~/composables/useApi.js'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const loginFormData = reactive({
  username: '',
  password: '',
})

const errorMessage = ref('')
const isLoading = ref(false)

const isFormInvalid = computed(() => !loginFormData.username || !loginFormData.password)

function getDefaultRoute(role) {
  if (role === 'LogisticsOperator') {
    return '/orders/create'
  }
  return '/orders'
}

function getSafeRedirect(role) {
  const redirect = route.query.redirect
  if (
      typeof redirect === 'string' &&
      redirect.startsWith('/') &&
      !redirect.startsWith('//') &&
      redirect !== '/auth/login'
  ) {
    return redirect
  }
  return getDefaultRoute(role)
}

function reset() {
  loginFormData.username = ''
  loginFormData.password = ''
  errorMessage.value = ''
}

async function handleLogin() {
  errorMessage.value = ''
  isLoading.value = true

  try {
    const userData = await authStore.login(loginFormData.username, loginFormData.password)
    await router.push(getSafeRedirect(userData.role))
  } catch (error) {
    errorMessage.value = extractApiError(error, 'Credenciais inválidas.')
  } finally {
    isLoading.value = false
  }
}
</script>