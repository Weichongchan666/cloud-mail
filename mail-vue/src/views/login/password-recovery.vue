<template>
  <div class="recovery-form">
    <span class="recovery-title">{{ t('passwordRecovery.' + title) }}</span>
    <el-alert v-if="status" :title="t('passwordRecovery.' + status)" :type="successful ? 'success' : 'error'"
              :closable="false" show-icon role="status" />
    <el-form v-if="!successful" label-position="top" @submit.prevent="submit">
      <el-form-item v-if="mode === 'request'" :label="t('passwordRecovery.accountEmail')">
        <el-input v-model="email" type="email" autocomplete="username" :maxlength="254" />
      </el-form-item>
      <template v-else-if="mode === 'reset'">
        <el-form-item :label="t('newPassword')">
          <el-input v-model="password" type="password" autocomplete="new-password" :maxlength="30" show-password />
        </el-form-item>
        <el-form-item :label="t('confirmPassword')">
          <el-input v-model="confirmation" type="password" autocomplete="new-password" :maxlength="30" show-password />
        </el-form-item>
      </template>
      <el-button class="submit-button" type="primary" native-type="submit" :loading="busy">
        {{ t('passwordRecovery.' + action) }}
      </el-button>
    </el-form>
    <el-button link type="primary" @click="goBack">{{ t('passwordRecovery.back') }}</el-button>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import router from '@/router';
import { confirmPasswordReset, requestPasswordReset, verifyRecoveryEmail } from '@/request/password-recovery.js';

const { t } = useI18n();
const fragment = new URLSearchParams(window.location.hash.slice(1));
const token = fragment.get('token') ?? '';
const actionFromLink = fragment.get('action');
if (window.location.hash) {
  const { pathname, search } = window.location;
  window.history.replaceState(window.history.state, '', pathname + search);
}
const mode = token && (actionFromLink === 'verify' || actionFromLink === 'reset') ? actionFromLink : 'request';
const title = { request: 'forgot', verify: 'verifyTitle', reset: 'resetTitle' }[mode];
const action = { request: 'sendReset', verify: 'confirmBackup', reset: 'savePassword' }[mode];
const email = ref('');
const password = ref('');
const confirmation = ref('');
const busy = ref(false);
const status = ref('');
const successful = computed(() => ['requestAccepted', 'verified', 'passwordReset'].includes(status.value));

async function submit() {
  if (busy.value || successful.value) return;
  status.value = '';
  if (mode === 'request' && !email.value.trim()) {
    status.value = 'invalid';
    return;
  }
  if (mode === 'reset' && (password.value.length < 6 || password.value !== confirmation.value)) {
    status.value = 'invalidPassword';
    return;
  }
  busy.value = true;
  try {
    const response = mode === 'request' ? await requestPasswordReset(email.value.trim())
      : mode === 'verify' ? await verifyRecoveryEmail(token)
      : await confirmPasswordReset(token, password.value, confirmation.value);
    status.value = response.state;
    if (status.value === 'passwordReset') {
      localStorage.removeItem('token');
      password.value = '';
      confirmation.value = '';
    }
  } catch {
    status.value = 'requestFailed';
  } finally {
    busy.value = false;
  }
}

function goBack() {
  router.replace(localStorage.getItem('token') ? { name: 'setting' } : { name: 'login' });
}
</script>

<style scoped>
.recovery-form { display: grid; gap: 12px; }
.recovery-title { color: var(--form-desc-color); }
.submit-button { width: 100%; }
</style>
