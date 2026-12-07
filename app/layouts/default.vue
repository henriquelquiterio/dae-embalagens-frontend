<script setup>
import { useAuthStore } from "~/stores/auth-store.js";

const router = useRouter()
const authStore = useAuthStore()
const { token, user } = storeToRefs(authStore)

function logout() {
  authStore.logout()
  router.push('/auth/login')
}
</script>

<template>
  <div>
    <nav>
      <nuxt-link to="/">Início</nuxt-link>
      <template v-if="!token">
        | <nuxt-link to="/auth/login">Login</nuxt-link>
      </template>
      <template v-else>
        <!-- Links específicos dos recursos das embalagens entram aqui -->
        | <span v-if="user">Olá, {{ user.name }} ({{ user.role }})</span>
        | <a href="#" @click.prevent="logout">Logout</a>
      </template>
    </nav>
    <hr>
    <div>
      <slot />
    </div>
  </div>
</template>