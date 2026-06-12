<template>
  <div>
    <div class="text-h6 text-weight-bold q-mb-xs">Buat Password Baru</div>
    <div class="text-caption text-grey-7 q-mb-lg">
      Masukkan password baru untuk akun Anda.
    </div>

    <q-form class="q-gutter-md" @submit.prevent="onSubmit">
      <q-input
        v-model="newPassword"
        :type="showPassword ? 'text' : 'password'"
        label="Password Baru"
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
        label="Simpan Password"
        color="primary"
        class="full-width"
        unelevated
        :loading="loading"
      />
    </q-form>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useQuasar } from "quasar";
import { api } from "src/boot/axios";

const route = useRoute();
const router = useRouter();
const $q = useQuasar();

const token = ref("");
const newPassword = ref("");
const showPassword = ref(false);
const loading = ref(false);

onMounted(() => {
  token.value = (route.query.token as string) ?? "";
  if (!token.value) {
    $q.notify({ type: "negative", message: "Token reset tidak ditemukan" });
    router.push({ name: "forgot-password" });
  }
});

async function onSubmit() {
  loading.value = true;
  try {
    await api.post("/auth/reset-password", {
      token: token.value,
      new_password: newPassword.value,
    });
    $q.notify({
      type: "positive",
      message: "Password berhasil diubah, silakan login",
    });
    router.push({ name: "login" });
  } catch (error: unknown) {
    const message =
      (error as { response?: { data?: { message?: string } } })?.response?.data
        ?.message ?? "Gagal reset password";
    $q.notify({ type: "negative", message });
  } finally {
    loading.value = false;
  }
}
</script>
