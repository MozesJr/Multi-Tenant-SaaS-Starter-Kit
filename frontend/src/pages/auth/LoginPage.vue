<template>
  <div>
    <div class="text-h6 text-weight-bold q-mb-xs">Masuk ke akun Anda</div>
    <div class="text-caption text-grey-7 q-mb-lg">
      Belum punya akun?
      <router-link :to="{ name: 'register' }" class="text-primary"
        >Daftar di sini</router-link
      >
    </div>

    <q-form class="q-gutter-md" @submit.prevent="onSubmit">
      <q-input
        v-model="form.email"
        type="email"
        label="Email"
        outlined
        dense
        :rules="[(val) => !!val || 'Email wajib diisi']"
      />

      <q-input
        v-model="form.password"
        :type="showPassword ? 'text' : 'password'"
        label="Password"
        outlined
        dense
        :rules="[(val) => !!val || 'Password wajib diisi']"
      >
        <template #append>
          <q-icon
            :name="showPassword ? 'visibility_off' : 'visibility'"
            class="cursor-pointer"
            @click="showPassword = !showPassword"
          />
        </template>
      </q-input>

      <div class="row justify-end">
        <router-link
          :to="{ name: 'forgot-password' }"
          class="text-caption text-primary"
        >
          Lupa password?
        </router-link>
      </div>

      <q-btn
        type="submit"
        label="Masuk"
        color="primary"
        class="full-width"
        unelevated
        :loading="loading"
      />
    </q-form>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useQuasar } from "quasar";
import { useAuthStore } from "src/stores/auth";

const router = useRouter();
const route = useRoute();
const $q = useQuasar();
const authStore = useAuthStore();

const loading = ref(false);
const showPassword = ref(false);

const form = reactive({
  email: "",
  password: "",
});

async function onSubmit() {
  loading.value = true;
  try {
    await authStore.login(form.email, form.password);
    const redirect = (route.query.redirect as string) ?? "/";
    router.push(redirect);
  } catch (error: unknown) {
    const message =
      (error as { response?: { data?: { message?: string } } })?.response?.data
        ?.message ?? "Login gagal, periksa kembali email dan password Anda";
    $q.notify({ type: "negative", message });
  } finally {
    loading.value = false;
  }
}
</script>
