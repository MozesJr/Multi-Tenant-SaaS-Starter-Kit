<template>
  <div>
    <div class="text-h6 text-weight-bold q-mb-xs">Buat akun baru</div>
    <div class="text-caption text-grey-7 q-mb-lg">
      Sudah punya akun?
      <router-link :to="{ name: 'login' }" class="text-primary"
        >Masuk di sini</router-link
      >
    </div>

    <q-form class="q-gutter-md" @submit.prevent="onSubmit">
      <q-input
        v-model="form.full_name"
        label="Nama Lengkap"
        outlined
        dense
        :rules="[(val) => !!val || 'Nama wajib diisi']"
      />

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
        hint="Minimal 8 karakter, kombinasi huruf besar, kecil, dan angka"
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

      <q-btn
        type="submit"
        label="Daftar"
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
import { useRouter } from "vue-router";
import { useQuasar } from "quasar";
import { useAuthStore } from "src/stores/auth";

const router = useRouter();
const $q = useQuasar();
const authStore = useAuthStore();

const loading = ref(false);
const showPassword = ref(false);

const form = reactive({
  full_name: "",
  email: "",
  password: "",
});

async function onSubmit() {
  loading.value = true;
  try {
    await authStore.register(form);
    $q.notify({ type: "positive", message: "Registrasi berhasil!" });
    router.push({ name: "dashboard" });
  } catch (error: unknown) {
    const message =
      (error as { response?: { data?: { message?: string | string[] } } })
        ?.response?.data?.message ?? "Registrasi gagal, silakan coba lagi";
    $q.notify({
      type: "negative",
      message: Array.isArray(message) ? message.join(", ") : message,
    });
  } finally {
    loading.value = false;
  }
}
</script>
