<template>
  <q-layout view="lHh Lpr lFf">
    <!-- ───────────────────────────────────── -->
    <!-- Topbar -->
    <!-- ───────────────────────────────────── -->
    <q-header bordered class="bg-white text-dark">
      <q-toolbar>
        <q-btn flat dense round icon="menu" @click="toggleLeftDrawer" />

        <q-toolbar-title>
          <q-breadcrumbs class="text-subtitle1">
            <template #separator>
              <q-icon name="chevron_right" color="grey-5" size="18px" />
            </template>
            <q-breadcrumbs-el
              v-for="(crumb, i) in breadcrumbs"
              :key="i"
              :label="crumb.label"
              :icon="crumb.icon"
              :to="crumb.to"
            />
          </q-breadcrumbs>
        </q-toolbar-title>

        <!-- Tenant Switcher -->
        <q-btn-dropdown
          v-if="authStore.tenants.length"
          flat
          no-caps
          class="q-mr-sm"
          :label="authStore.activeTenant?.name ?? 'Pilih Tenant'"
          icon="business"
        >
          <q-list>
            <q-item
              v-for="tenant in authStore.tenants"
              :key="tenant.id"
              clickable
              v-close-popup
              :active="tenant.id === authStore.activeTenant?.id"
              @click="onSwitchTenant(tenant)"
            >
              <q-item-section avatar>
                <q-icon name="business" />
              </q-item-section>
              <q-item-section>
                <q-item-label>{{ tenant.name }}</q-item-label>
                <q-item-label caption>{{
                  tenant.my_role ?? "ADMIN"
                }}</q-item-label>
              </q-item-section>
            </q-item>

            <q-separator />

            <q-item clickable v-close-popup :to="{ name: 'tenants' }">
              <q-item-section avatar>
                <q-icon name="add" />
              </q-item-section>
              <q-item-section>Kelola Tenant</q-item-section>
            </q-item>
          </q-list>
        </q-btn-dropdown>

        <!-- Dark Mode Toggle -->
        <q-btn
          flat
          dense
          round
          :icon="$q.dark.isActive ? 'light_mode' : 'dark_mode'"
          class="q-mr-xs"
          @click="$q.dark.toggle()"
        />

        <!-- User Menu -->
        <q-btn-dropdown flat no-caps :label="authStore.user?.full_name">
          <template #default>
            <q-list>
              <q-item clickable v-close-popup :to="{ name: 'settings' }">
                <q-item-section avatar>
                  <q-icon name="settings" />
                </q-item-section>
                <q-item-section>Pengaturan</q-item-section>
              </q-item>
              <q-separator />
              <q-item clickable v-close-popup @click="onLogout">
                <q-item-section avatar>
                  <q-icon name="logout" color="negative" />
                </q-item-section>
                <q-item-section class="text-negative">Logout</q-item-section>
              </q-item>
            </q-list>
          </template>
        </q-btn-dropdown>
      </q-toolbar>
    </q-header>

    <!-- ───────────────────────────────────── -->
    <!-- Sidebar -->
    <!-- ───────────────────────────────────── -->
    <q-drawer v-model="leftDrawerOpen" show-if-above bordered :width="260">
      <div class="row items-center q-pa-md q-gutter-sm">
        <q-avatar color="primary" text-color="white" icon="hub" size="36px" />
        <div class="text-subtitle1 text-weight-bold">SaaS Starter</div>
      </div>

      <q-separator />

      <q-list padding>
        <q-item
          v-for="link in navLinks"
          :key="link.name"
          clickable
          v-ripple
          :to="{ name: link.name }"
          active-class="text-primary bg-blue-1"
        >
          <q-item-section avatar>
            <q-icon :name="link.icon" />
          </q-item-section>
          <q-item-section>{{ link.label }}</q-item-section>
        </q-item>
      </q-list>
    </q-drawer>

    <!-- ───────────────────────────────────── -->
    <!-- Page Content -->
    <!-- ───────────────────────────────────── -->
    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import { ref, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore, type Tenant } from "src/stores/auth";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const leftDrawerOpen = ref(false);

function toggleLeftDrawer() {
  leftDrawerOpen.value = !leftDrawerOpen.value;
}

// ─────────────────────────────────────────
// Sidebar Navigation
// ─────────────────────────────────────────
const navLinks = [
  { name: "dashboard", label: "Dashboard", icon: "dashboard" },
  { name: "tenants", label: "Tenants", icon: "business" },
  { name: "settings", label: "Pengaturan", icon: "settings" },
];

// ─────────────────────────────────────────
// Breadcrumbs — derived dari route
// ─────────────────────────────────────────
const breadcrumbs = computed(() => {
  const crumbs: { label: string; icon?: string; to?: { name: string } }[] = [
    { label: "Home", icon: "home", to: { name: "dashboard" } },
  ];

  const current = navLinks.find((l) => l.name === route.name);
  if (current && current.name !== "dashboard") {
    crumbs.push({ label: current.label });
  }

  return crumbs;
});

// ─────────────────────────────────────────
// Tenant Switch
// ─────────────────────────────────────────
function onSwitchTenant(tenant: Tenant) {
  authStore.setActiveTenant(tenant);
  router.go(0); // reload page agar data tenant-scoped refresh
}

// ─────────────────────────────────────────
// Logout
// ─────────────────────────────────────────
async function onLogout() {
  await authStore.logout();
  router.push({ name: "login" });
}
</script>
