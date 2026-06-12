<template>
  <q-layout view="lHh Lpr lFf">
    <q-page-container>
      <q-page class="auth-bg flex flex-center">
        <div
          class="column items-center q-gutter-md"
          style="width: 100%; max-width: 420px"
        >
          <div class="row items-center q-gutter-sm q-mb-md">
            <q-avatar
              color="primary"
              text-color="white"
              icon="hub"
              size="42px"
            />
            <div class="text-h5 text-weight-bold">SaaS Starter</div>
          </div>

          <q-card class="app-card full-width" flat bordered>
            <q-card-section class="q-pa-lg">
              <router-view />
            </q-card-section>
          </q-card>

          <q-btn
            flat
            dense
            round
            :icon="$q.dark.isActive ? 'light_mode' : 'dark_mode'"
            @click="$q.dark.toggle()"
          />
        </div>
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts"></script>
