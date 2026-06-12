<template>
  <q-page class="q-pa-md">
    <div class="row items-center justify-between q-mb-md">
      <div class="text-h5 text-weight-bold">Anggota Tenant</div>
      <q-btn
        v-if="authStore.isTenantAdmin"
        color="primary"
        icon="person_add"
        label="Invite Member"
        unelevated
        @click="showInviteDialog = true"
      />
    </div>

    <q-table
      :rows="members"
      :columns="columns"
      row-key="id"
      :loading="loading"
      flat
      bordered
    >
      <template #body-cell-role="props">
        <q-td :props="props">
          <q-badge :color="props.row.role === 'ADMIN' ? 'primary' : 'grey-6'">
            {{ props.row.role }}
          </q-badge>
        </q-td>
      </template>

      <template #body-cell-status="props">
        <q-td :props="props">
          <q-badge
            :color="
              props.row.invite_status === 'ACCEPTED' ? 'positive' : 'warning'
            "
          >
            {{ props.row.invite_status }}
          </q-badge>
        </q-td>
      </template>

      <template #body-cell-actions="props">
        <q-td :props="props">
          <q-btn
            v-if="authStore.isTenantAdmin"
            flat
            dense
            round
            icon="delete"
            color="negative"
            @click="onRemoveMember(props.row.id)"
          />
        </q-td>
      </template>
    </q-table>

    <!-- Invite Dialog -->
    <q-dialog v-model="showInviteDialog">
      <q-card style="min-width: 360px">
        <q-card-section>
          <div class="text-h6">Invite Member Baru</div>
        </q-card-section>

        <q-card-section class="q-gutter-md">
          <q-input
            v-model="inviteForm.email"
            type="email"
            label="Email"
            outlined
            dense
          />
          <q-select
            v-model="inviteForm.role"
            :options="['ADMIN', 'MEMBER']"
            label="Role"
            outlined
            dense
          />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn flat label="Batal" v-close-popup />
          <q-btn
            color="primary"
            label="Kirim Invite"
            :loading="inviting"
            @click="onInvite"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from "vue";
import { useQuasar } from "quasar";
import { api } from "src/boot/axios";
import { useAuthStore } from "src/stores/auth";

interface TenantMemberRow {
  id: string;
  role: "ADMIN" | "MEMBER";
  invite_status: string;
  user: { full_name: string; email: string };
}

const props = defineProps<{ tenantId: string }>();

const $q = useQuasar();
const authStore = useAuthStore();

const members = ref<TenantMemberRow[]>([]);
const loading = ref(false);
const inviting = ref(false);
const showInviteDialog = ref(false);

const inviteForm = reactive({
  email: "",
  role: "MEMBER" as "ADMIN" | "MEMBER",
});

const columns = [
  {
    name: "full_name",
    label: "Nama",
    field: (row: TenantMemberRow) => row.user.full_name,
    align: "left" as const,
  },
  {
    name: "email",
    label: "Email",
    field: (row: TenantMemberRow) => row.user.email,
    align: "left" as const,
  },
  { name: "role", label: "Role", field: "role", align: "left" as const },
  {
    name: "status",
    label: "Status",
    field: "invite_status",
    align: "left" as const,
  },
  { name: "actions", label: "Aksi", field: "actions", align: "right" as const },
];

async function loadMembers() {
  loading.value = true;
  try {
    const { data } = await api.get(`/tenants/${props.tenantId}/members`);
    members.value = data.data;
  } finally {
    loading.value = false;
  }
}

async function onInvite() {
  inviting.value = true;
  try {
    await api.post(`/tenants/${props.tenantId}/members/invite`, inviteForm);
    $q.notify({ type: "positive", message: "Invite berhasil dikirim" });
    showInviteDialog.value = false;
    inviteForm.email = "";
    await loadMembers();
  } catch (error: unknown) {
    const message =
      (error as { response?: { data?: { message?: string } } })?.response?.data
        ?.message ?? "Gagal mengirim invite";
    $q.notify({ type: "negative", message });
  } finally {
    inviting.value = false;
  }
}

async function onRemoveMember(memberId: string) {
  $q.dialog({
    title: "Hapus Member",
    message: "Apakah Anda yakin ingin menghapus member ini?",
    cancel: true,
    persistent: true,
  }).onOk(async () => {
    await api.delete(`/tenants/${props.tenantId}/members/${memberId}`);
    $q.notify({ type: "positive", message: "Member berhasil dihapus" });
    await loadMembers();
  });
}

onMounted(loadMembers);
</script>
