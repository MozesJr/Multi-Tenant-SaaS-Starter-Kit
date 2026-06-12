<template>
  <div>
    <div class="text-h6 text-weight-bold q-mb-xs">Reset Password</div>
    <div class="text-caption text-grey-7 q-mb-lg">
      Masukkan email Anda, kami akan kirim link reset password.
    </div>

    <q-form v-if="!submitted" class="q-gutter-md" @submit.prevent="onSubmit">
      <q-input
        v-model="email"
        type="email"
        label="Email"
        outlined
        dense
        :rules="[(val) => !!val || 'Email wajib diisi']"
      />

      <q-btn
        type="submit"
        label="Kirim Link Reset"
        color="primary"
        class="full-width"
        unelevated
        :loading="loading"
      />
    </q-form>

    <div v-else class="text-center q-py-md">
      <q-icon name="mark_email_read" size="48px" color="primary" />
      <div class="q-mt-sm">
        Jika email <strong>{{ email }}</strong> terdaftar, link reset password
        telah dikirim.
      </div>
    </div>

    <div class="text-center q-mt-md">
      <router-link :to="{ name: 'login' }" class="text-caption text-primary">
        ← Kembali ke Login
      </router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { api } from "src/boot/axios";

const email = ref("");
const loading = ref(false);
const submitted = ref(false);

async function onSubmit() {
  loading.value = true;
  try {
    await api.post("/auth/forgot-password", { email: email.value });
    submitted.value = true;
  } finally {
    loading.value = false;
  }
}
</script>
