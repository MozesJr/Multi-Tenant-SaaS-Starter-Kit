<template>
  <q-page class="flex flex-center column q-gutter-md">
    <div class="text-h1 text-weight-bold text-grey-4">404</div>
    <div class="text-h6">Halaman tidak ditemukan</div>
    <q-btn
      color="primary"
      label="Kembali ke Dashboard"
      unelevated
      :to="{ name: 'dashboard' }"
    />
  </q-page>
</template>

<script setup lang="ts"></script>
