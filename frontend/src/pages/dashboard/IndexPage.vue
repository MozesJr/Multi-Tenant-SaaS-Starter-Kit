<template>
  <q-page class="q-pa-md">
    <div class="text-h5 text-weight-bold q-mb-xs">
      Selamat datang, {{ authStore.user?.full_name }} 👋
    </div>
    <div class="text-caption text-grey-7 q-mb-lg">
      Berikut ringkasan aktivitas tenant
      <strong>{{ authStore.activeTenant?.name }}</strong>
    </div>

    <!-- Stat Cards -->
    <div class="row q-col-gutter-md q-mb-lg">
      <div
        v-for="stat in stats"
        :key="stat.label"
        class="col-12 col-sm-6 col-md-3"
      >
        <q-card class="app-card" flat bordered>
          <q-card-section>
            <div class="row items-center no-wrap">
              <div class="col">
                <div class="text-caption text-grey-7">{{ stat.label }}</div>
                <div class="text-h5 text-weight-bold q-mt-xs">
                  {{ stat.value }}
                </div>
              </div>
              <q-avatar
                :color="stat.color"
                text-color="white"
                :icon="stat.icon"
                size="42px"
              />
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- Placeholder content -->
    <div class="row q-col-gutter-md">
      <div class="col-12 col-md-8">
        <q-card class="app-card" flat bordered>
          <q-card-section>
            <div class="text-subtitle1 text-weight-bold q-mb-md">
              Aktivitas Terbaru
            </div>
            <q-list separator>
              <q-item v-for="i in 3" :key="i">
                <q-item-section avatar>
                  <q-icon name="info" color="primary" />
                </q-item-section>
                <q-item-section>
                  <q-item-label>Belum ada aktivitas</q-item-label>
                  <q-item-label caption>Data akan muncul di sini</q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-card-section>
        </q-card>
      </div>

      <div class="col-12 col-md-4">
        <q-card class="app-card" flat bordered>
          <q-card-section>
            <div class="text-subtitle1 text-weight-bold q-mb-md">
              Info Tenant
            </div>
            <q-list>
              <q-item>
                <q-item-section>
                  <q-item-label caption>Nama</q-item-label>
                  <q-item-label>{{
                    authStore.activeTenant?.name ?? "-"
                  }}</q-item-label>
                </q-item-section>
              </q-item>
              <q-item>
                <q-item-section>
                  <q-item-label caption>Slug</q-item-label>
                  <q-item-label>{{
                    authStore.activeTenant?.slug ?? "-"
                  }}</q-item-label>
                </q-item-section>
              </q-item>
              <q-item>
                <q-item-section>
                  <q-item-label caption>Status</q-item-label>
                  <q-item-label>
                    <q-badge :color="statusColor">
                      {{ authStore.activeTenant?.status ?? "-" }}
                    </q-badge>
                  </q-item-label>
                </q-item-section>
              </q-item>
              <q-item>
                <q-item-section>
                  <q-item-label caption>Role Anda</q-item-label>
                  <q-item-label>{{
                    authStore.activeTenantRole ?? "-"
                  }}</q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-card-section>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useAuthStore } from "src/stores/auth";

const authStore = useAuthStore();

const stats = [
  { label: "Total Members", value: "-", icon: "people", color: "primary" },
  { label: "Active Roles", value: "-", icon: "badge", color: "positive" },
  { label: "Pending Invites", value: "-", icon: "mail", color: "warning" },
  { label: "Tenant Status", value: "-", icon: "business", color: "info" },
];

const statusColor = computed(() => {
  const status = authStore.activeTenant?.status;
  if (status === "ACTIVE") return "positive";
  if (status === "TRIAL") return "warning";
  return "negative";
});
</script>
