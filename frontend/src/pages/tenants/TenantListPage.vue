<template>
  <q-page class="q-pa-md">
    <div class="row items-center justify-between q-mb-md">
      <div class="text-h5 text-weight-bold">Tenant Saya</div>
      <q-btn
        color="primary"
        icon="add"
        label="Buat Tenant"
        unelevated
        @click="showCreateDialog = true"
      />
    </div>

    <div class="row q-col-gutter-md">
      <div
        v-for="tenant in authStore.tenants"
        :key="tenant.id"
        class="col-12 col-sm-6 col-md-4"
      >
        <q-card class="app-card" flat bordered>
          <q-card-section>
            <div class="row items-center q-gutter-sm">
              <q-avatar color="primary" text-color="white" icon="business" />
              <div>
                <div class="text-subtitle1 text-weight-bold">
                  {{ tenant.name }}
                </div>
                <div class="text-caption text-grey-7">{{ tenant.slug }}</div>
              </div>
            </div>
          </q-card-section>
          <q-separator />
          <q-card-actions align="between">
            <q-badge
              :color="tenant.status === 'ACTIVE' ? 'positive' : 'warning'"
            >
              {{ tenant.status }}
            </q-badge>
            <q-btn
              flat
              dense
              label="Kelola Members"
              color="primary"
              :to="{ name: 'tenant-members', params: { tenantId: tenant.id } }"
            />
          </q-card-actions>
        </q-card>
      </div>
    </div>

    <!-- Create Tenant Dialog -->
    <q-dialog v-model="showCreateDialog">
      <q-card style="min-width: 360px">
        <q-card-section>
          <div class="text-h6">Buat Tenant Baru</div>
        </q-card-section>

        <q-card-section class="q-gutter-md">
          <q-input v-model="form.name" label="Nama Tenant" outlined dense />
          <q-input
            v-model="form.slug"
            label="Slug"
            hint="Lowercase, angka, dan tanda hubung saja"
            outlined
            dense
          />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn flat label="Batal" v-close-popup />
          <q-btn
            color="primary"
            label="Buat"
            :loading="loading"
            @click="onCreate"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { reactive, ref } from "vue";
import { useQuasar } from "quasar";
import { api } from "src/boot/axios";
import { useAuthStore } from "src/stores/auth";

const $q = useQuasar();
const authStore = useAuthStore();

const showCreateDialog = ref(false);
const loading = ref(false);

const form = reactive({
  name: "",
  slug: "",
});

async function onCreate() {
  loading.value = true;
  try {
    await api.post("/tenants", form);
    await authStore.loadTenants();
    $q.notify({ type: "positive", message: "Tenant berhasil dibuat" });
    showCreateDialog.value = false;
    form.name = "";
    form.slug = "";
  } catch (error: unknown) {
    const message =
      (error as { response?: { data?: { message?: string } } })?.response?.data
        ?.message ?? "Gagal membuat tenant";
    $q.notify({ type: "negative", message });
  } finally {
    loading.value = false;
  }
}
</script>
