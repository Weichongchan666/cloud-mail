<template>
  <div class="sms-connection">
    <div class="sms-connection-summary">
      <span v-if="saved">{{ providerLabel(saved.provider) }}</span>
      <el-tag v-if="saved" size="small" :type="saved.demo ? 'info' : 'success'">
        {{ t(saved.demo ? 'sms.demo' : 'sms.live') }}
      </el-tag>
      <span v-if="saved?.hasKey && !saved.demo" class="sms-connection-hint">{{ t('sms.connectionSettings.keyHint') }}</span>
      <span v-if="loading" class="sms-connection-hint">…</span>
      <span v-else-if="loadError" class="sms-connection-hint">{{ loadError }}</span>
    </div>

    <el-form class="sms-connection-form" label-position="top" @submit.prevent="submit">
      <el-form-item :label="t('sms.provider')">
        <div class="provider-row">
          <el-select v-model="form.provider" :disabled="Boolean(busy)" class="provider-select">
            <el-option label="Hero SMS" value="hero" />
            <el-option label="SMSBower" value="smsbower" />
          </el-select>
          <el-link :href="form.provider === 'hero' ? 'https://hero-sms.com/cn/api#description/introduction' : 'https://smsbower.app/cn/api?page=client'"
                   type="primary" target="_blank" rel="noopener noreferrer">{{ t('sms.docs') }}</el-link>
        </div>
      </el-form-item>
      <el-form-item :label="t('sms.connectionSettings.mode')">
        <el-radio-group v-model="form.demo" :disabled="Boolean(busy)">
          <el-radio-button :value="true">{{ t('sms.demo') }}</el-radio-button>
          <el-radio-button :value="false">{{ t('sms.live') }}</el-radio-button>
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="!form.demo" :label="t('sms.providerCredentials', { provider: providerLabel(form.provider) })">
        <el-input v-model="form.apiKey" type="password" show-password :maxlength="256" autocomplete="new-password"
                  :disabled="Boolean(busy)" :placeholder="t(canReuseKey ? 'sms.connectionSettings.reuse' : 'sms.enterKey')" />
      </el-form-item>
      <p v-else class="sms-connection-hint">{{ t('sms.demoHint') }}</p>

      <el-alert v-if="feedback" class="sms-feedback" show-icon :closable="false" :type="feedback.type" :title="feedback.title">
        <template v-if="feedback.detail" #default>{{ feedback.detail }}</template>
      </el-alert>
      <div class="sms-connection-actions">
        <el-button :disabled="busy === 'save'" :loading="busy === 'test'" @click="test">{{ t('sms.check') }}</el-button>
        <el-button type="primary" :disabled="busy === 'test'" :loading="busy === 'save'" @click="submit">{{ t('save') }}</el-button>
      </div>
    </el-form>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { useI18n } from 'vue-i18n';
import { saveSmsSettings, smsSettings, testSmsSettings } from '@/request/sms.js';

const { t } = useI18n();
const saved = ref(null);
const loading = ref(false);
const loadError = ref('');
const busy = ref('');
const feedback = ref(null);
const form = reactive({ provider: 'hero', demo: true, apiKey: '', revision: '' });
const canReuseKey = computed(() => saved.value?.provider === form.provider && saved.value?.hasKey);
const providerLabel = (provider) => provider === 'hero' ? 'Hero SMS' : 'SMSBower';

watch(() => form.provider, () => { form.apiKey = ''; });
watch(() => [form.provider, form.demo, form.apiKey], () => { feedback.value = null; });

async function loadSettings() {
  if (loading.value) return false;
  loading.value = true;
  loadError.value = '';
  try {
    const settings = await smsSettings();
    saved.value = settings;
    Object.assign(form, { provider: settings.provider, demo: settings.demo, revision: settings.revision, apiKey: '' });
    return true;
  } catch {
    loadError.value = t('sms.requestFailed');
    return false;
  } finally {
    loading.value = false;
  }
}

onMounted(loadSettings);

function errorFor(response) {
  const { state, httpStatus } = response;
  const labels = {
    keyRequired: 'sms.enterKey',
    keyUnreadable: 'sms.connectionSettings.keyUnreadable',
    rejected: 'sms.connectionSettings.rejected',
    settingsChanged: 'sms.states.settingsChanged',
    saveFailed: 'sms.connectionSettings.saveFailed',
  };
  const message = t(labels[state] || (['networkError', 'timeout', 'httpError', 'rateLimited'].includes(state)
    ? `sms.states.${state}` : 'sms.requestFailed'));
  return { type: 'error', title: message, detail: httpStatus ? `HTTP ${httpStatus}` : '' };
}

function payload() {
  return { ...form, apiKey: form.demo ? '' : form.apiKey.trim() };
}

async function test() {
  if (busy.value) return;
  busy.value = 'test';
  feedback.value = null;
  try {
    const response = await testSmsSettings(payload());
    if (response.state !== 'connected') {
      feedback.value = errorFor(response);
      return;
    }
    const balance = response.balance + (form.provider === 'hero' ? ' USD' : '');
    feedback.value = {
      type: 'success', title: t(form.demo ? 'sms.demoSuccess' : 'sms.connectionSettings.connected'),
      detail: t(form.demo ? 'sms.demoBalance' : 'sms.balance', { balance }),
    };
  } catch {
    feedback.value = { type: 'error', title: t('sms.requestFailed') };
  } finally {
    busy.value = '';
  }
}

async function submit() {
  if (busy.value) return;
  busy.value = 'save';
  feedback.value = null;
  try {
    const response = await saveSmsSettings(payload());
    if (response.state !== 'saved') {
      feedback.value = errorFor(response);
      return;
    }
    saved.value = response.settings;
    Object.assign(form, { revision: response.settings.revision, apiKey: '' });
    ElMessage.success(t('saveSuccessMsg'));
  } catch {
    feedback.value = { type: 'error', title: t('sms.connectionSettings.saveFailed') };
  } finally {
    busy.value = '';
  }
}
</script>

<style scoped>
.sms-connection { display: grid; gap: 18px; }
.sms-connection-summary { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; }
.sms-connection-form { max-width: 560px; }
.provider-row { display: flex; align-items: center; gap: 14px; width: 100%; }
.provider-select { width: 100%; max-width: 420px; }
.provider-row :deep(.el-link) { flex: 0 0 auto; white-space: nowrap; }
.sms-connection-hint { color: var(--el-text-color-secondary); font-size: 12px; line-height: 1.6; }
.sms-feedback { margin: 8px 0 16px; }
.sms-connection-actions { display: flex; flex-wrap: wrap; gap: 10px; }
</style>
