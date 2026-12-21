<template>
  <div class="item">
    <div>{{ t('passwordRecovery.backupTitle') }}</div>
    <div class="backup-settings">
      <span>{{ settings?.email || t('passwordRecovery.notBound') }}</span>
      <el-tag v-if="settings?.email" type="success" effect="plain">{{ t('passwordRecovery.active') }}</el-tag>
      <el-button type="primary" :loading="loading" @click="open">{{ t('passwordRecovery.manage') }}</el-button>
      <small v-if="settings?.pendingEmail">{{ t('passwordRecovery.pending', { email: settings.pendingEmail }) }}</small>
    </div>
    <el-dialog v-model="visible" :title="t('passwordRecovery.backupTitle')" width="min(420px, 92vw)" @closed="clear">
      <el-form label-position="top" @submit.prevent="send">
        <el-form-item :label="t('passwordRecovery.backupTitle')">
          <el-input v-model="email" type="email" autocomplete="email" :maxlength="254" />
        </el-form-item>
        <el-form-item :label="t('passwordRecovery.currentPassword')">
          <el-input v-model="password" type="password" autocomplete="current-password" :maxlength="256" show-password />
        </el-form-item>
        <el-alert v-if="status" :title="t('passwordRecovery.' + status)"
                  :type="status === 'verificationSent' ? 'success' : 'error'" :closable="false" show-icon />
        <el-button class="send-button" type="primary" native-type="submit" :loading="busy">
          {{ t('passwordRecovery.sendVerification') }}
        </el-button>
      </el-form>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { beginRecoveryVerification, getRecoverySettings } from '@/request/password-recovery.js';

const { t } = useI18n();
const settings = ref(null);
const loading = ref(false);
const visible = ref(false);
const busy = ref(false);
const email = ref('');
const password = ref('');
const status = ref('');

async function load() {
  loading.value = true;
  try {
    settings.value = await getRecoverySettings();
    return true;
  } catch {
    return false;
  } finally {
    loading.value = false;
  }
}

onMounted(load);

async function open() {
  clear();
  if (!await load()) status.value = 'requestFailed';
  visible.value = true;
}

function clear() {
  email.value = '';
  password.value = '';
  status.value = '';
}

async function send() {
  if (busy.value) return;
  if (!email.value.trim() || !password.value) {
    status.value = 'invalid';
    return;
  }
  busy.value = true;
  try {
    const response = await beginRecoveryVerification(email.value.trim(), password.value);
    status.value = response.state;
    if (status.value === 'verificationSent') await load();
  } catch {
    status.value = 'requestFailed';
  } finally {
    password.value = '';
    busy.value = false;
  }
}
</script>

<style scoped>
.backup-settings { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; overflow-wrap: anywhere; }
.backup-settings small { flex-basis: 100%; color: var(--el-text-color-secondary); text-align: right; }
.send-button { width: 100%; margin-top: 12px; }
</style>
