<template>
  <q-page class="q-pa-md">
    <div class="text-h5 text-weight-bold q-mb-md">Pengaturan</div>

    <q-card class="app-card" flat bordered style="max-width: 480px">
      <q-card-section>
        <div class="text-subtitle1 text-weight-bold q-mb-md">Profil</div>
        <q-list>
          <q-item>
            <q-item-section>
              <q-item-label caption>Nama Lengkap</q-item-label>
              <q-item-label>{{ authStore.user?.full_name }}</q-item-label>
            </q-item-section>
          </q-item>
          <q-item>
            <q-item-section>
              <q-item-label caption>Email</q-item-label>
              <q-item-label>{{ authStore.user?.email }}</q-item-label>
            </q-item-section>
          </q-item>
          <q-item>
            <q-item-section>
              <q-item-label caption>Role Global</q-item-label>
              <q-item-label>{{ authStore.user?.global_role }}</q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </q-card-section>

      <q-separator />

      <q-card-section>
        <div class="text-subtitle1 text-weight-bold q-mb-md">Tampilan</div>
        <q-item tag="label">
          <q-item-section>
            <q-item-label>Dark Mode</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-toggle
              :model-value="$q.dark.isActive"
              @update:model-value="$q.dark.toggle()"
            />
          </q-item-section>
        </q-item>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup lang="ts">
import { useAuthStore } from "src/stores/auth";

const authStore = useAuthStore();
</script>
