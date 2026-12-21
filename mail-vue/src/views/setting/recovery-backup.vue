<template>
  <div>
    <div class="backup-settings">
      <div class="backup-summary">
        <span v-if="settings?.email" class="backup-email" :title="settings.email">
          {{ settings.email }}
        </span>
        <el-tag v-else type="info" effect="plain" size="small" round>{{ t('passwordRecovery.notBound') }}</el-tag>
        <span v-if="settings?.pendingEmail" class="backup-status" :title="pendingSummary">
          {{ t('passwordRecovery.pendingStatus') }}
        </span>
        <span v-else-if="settings?.email" class="backup-status">{{ t('passwordRecovery.active') }}</span>
      </div>
      <el-button type="primary" plain :loading="loading" @click="open">{{ t('passwordRecovery.manage') }}</el-button>
    </div>
    <el-dialog v-model="visible" :title="t('passwordRecovery.backupTitle')" width="min(340px, calc(100vw - 32px))"
               @closed="clear">
      <form class="backup-form" @submit.prevent="send">
        <div v-if="pendingSummary" class="backup-pending">{{ pendingSummary }}</div>
        <el-input :model-value="email" inputmode="email" autocomplete="email" :maxlength="254"
                  :placeholder="t('emailAccount')" :aria-label="t('passwordRecovery.backupTitle')" @input="updateEmail">
          <template #append>
            <el-select v-model="emailDomain" class="backup-domain-select" filterable clearable
                       :placeholder="t('passwordRecovery.emailDomain')" :aria-label="t('passwordRecovery.emailDomain')"
                       @change="changeEmailDomain">
              <el-option-group v-for="group in commonDomains" :key="group.label" :label="t(group.label)">
                <el-option v-for="domain in group.domains" :key="domain" :label="`@${domain}`" :value="domain" />
              </el-option-group>
            </el-select>
          </template>
        </el-input>
        <el-input v-model="password" type="password" autocomplete="current-password" :maxlength="256" show-password
                  :placeholder="t('passwordRecovery.currentPassword')" :aria-label="t('passwordRecovery.currentPassword')" />
        <el-alert v-if="status" :title="t('passwordRecovery.' + status)"
                  :type="status === 'verificationSent' ? 'success' : 'error'" :closable="false" show-icon />
        <el-button type="primary" native-type="submit" :loading="busy">
          {{ t('passwordRecovery.sendVerification') }}
        </el-button>
      </form>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { beginRecoveryVerification, getRecoverySettings } from '@/request/password-recovery.js';
import { isEmail } from '@/utils/verify-utils.js';

const commonDomains = [
  {
    label: 'passwordRecovery.domesticDomains',
    domains: [
      'qq.com', 'foxmail.com', '163.com', '126.com', 'yeah.net', 'sina.com', 'sina.cn',
      'vip.sina.com', 'sohu.com', 'aliyun.com', '139.com', '189.cn', '21cn.com', 'tom.com',
    ],
  },
  {
    label: 'passwordRecovery.internationalDomains',
    domains: [
      'gmail.com', 'outlook.com', 'hotmail.com', 'live.com', 'msn.com', 'icloud.com', 'me.com',
      'mac.com', 'yahoo.com', 'yahoo.co.jp', 'ymail.com', 'aol.com', 'proton.me', 'protonmail.com',
      'pm.me', 'gmx.com', 'gmx.de', 'mail.com', 'zoho.com', 'zohomail.com', 'fastmail.com',
      'tuta.com', 'tutanota.com', 'yandex.com', 'yandex.ru', 'mail.ru', 'naver.com', 'daum.net',
      'hanmail.net', 'nate.com',
    ],
  },
];

const { t } = useI18n();
const settings = ref(null);
const loading = ref(false);
const visible = ref(false);
const busy = ref(false);
const email = ref('');
const emailDomain = ref('');
const password = ref('');
const status = ref('');
const pendingSummary = computed(() => settings.value?.pendingEmail
  ? t('passwordRecovery.pending', { email: settings.value.pendingEmail })
  : '');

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
  emailDomain.value = '';
  password.value = '';
  status.value = '';
}

function updateEmail(value) {
  email.value = value;
  if (value.includes('@')) emailDomain.value = '';
}

function changeEmailDomain(domain) {
  if (domain) email.value = email.value.split('@', 1)[0];
}

async function send() {
  if (busy.value) return;
  const localPart = email.value.trim();
  const address = emailDomain.value ? `${localPart}@${emailDomain.value}` : localPart;
  if (address.length > 254 || !isEmail(address) || !password.value) {
    status.value = 'invalid';
    return;
  }
  busy.value = true;
  try {
    const response = await beginRecoveryVerification(address, password.value);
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
.backup-settings {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}

.backup-summary {
  display: flex;
  align-items: center;
  max-width: 100%;
  min-height: 20px;
  gap: 6px;
}

.backup-email {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.backup-status {
  flex-shrink: 0;
  white-space: nowrap;
}

.backup-status,
.backup-pending {
  color: var(--el-text-color-secondary);
}

.backup-status {
  font-size: 12px;
}

.backup-pending {
  overflow-wrap: anywhere;
}

.backup-domain-select {
  width: clamp(112px, 36vw, 136px);
}

.backup-form {
  display: flex;
  flex-direction: column;
  gap: 15px;
}
</style>
