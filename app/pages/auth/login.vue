<template>
  <h1>Login</h1>
  <form @submit.prevent="login">
    <div>
      Username: <input v-model.trim="loginFormData.username" />
    </div>
    <div>
      Password: <input v-model.trim="loginFormData.password" type="password" />
    </div>
    <button type="submit" :disabled="isFormInvalid">LOGIN</button>
    <button type="reset" @click="reset">RESET</button>
  </form>

  <div v-if="messages.length > 0">
    <h3>Messages</h3>
    <div v-for="(message, index) in messages" :key="index">
      <pre>{{ message }}</pre>
    </div>
  </div>
</template>

<script setup>
import { useAuthStore } from "~/stores/auth-store.js"

const config = useRuntimeConfig()
const api = config.public.apiBase
const router = useRouter()

const authStore = useAuthStore()
const { token, user } = storeToRefs(authStore)

const loginFormData = reactive({
  username: null,
  password: null,
})

const messages = ref([])

const isFormInvalid = computed(() => {
  return !loginFormData.username || !loginFormData.password
})

function reset() {
  authStore.logout()
  loginFormData.username = null
  loginFormData.password = null
  messages.value = []
}

async function login() {
  try {
    await $fetch(`${api}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/plain',
      },
      body: loginFormData,
      onResponse({ request, response, options }) {
        messages.value.unshift({
          endpoint: `${options.method} ${request}`,
          status: `${response.status} ${response.statusText}`,
          body: response._data,
        })
        if (response.status === 200) {
          token.value = response._data
          getUserInfo()
        }
      },
    })
  } catch (e) {
    console.error('Login request failed: ', e)
  }
}

async function getUserInfo() {
  try {
    await $fetch(`${api}/auth/user`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${token.value}`,
      },
      onResponse({ request, response, options }) {
        messages.value.unshift({
          endpoint: `${options.method} ${request}`,
          status: `${response.status} ${response.statusText}`,
          body: response._data,
        })
        if (response.status === 200) {
          user.value = response._data
          if (user.value.role === 'CLIENTE' || user.value.role === 'CLIENT') {
            router.push('/client/orders')
          } else {
            router.push('/orders')
          }
        }
      },
    })
  } catch (e) {
    console.error('User info request failed: ', e)
  }
}
</script>