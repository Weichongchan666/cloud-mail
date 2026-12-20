<template>
  <el-scrollbar class="virtual-card-page">
    <main class="page-content">
      <el-alert v-if="loadFailed" :title="t('virtualCard.loadFailed')" type="error" :closable="false" show-icon>
        <el-button link type="primary" @click="loadOptions">{{ t('virtualCard.retry') }}</el-button>
      </el-alert>
      <el-card v-else-if="!options" shadow="never">
        <el-skeleton :rows="5" animated />
      </el-card>

      <div v-else class="card-layout">
        <el-card shadow="never">
          <template #header><h2 class="card-heading">{{ t('virtualCard.setup') }}</h2></template>
          <el-form label-position="top" :disabled="Boolean(busy)" @submit.prevent="issueCard">
            <div class="form-grid">
              <el-form-item :label="t('virtualCard.cardType')">
                <el-select v-model="form.cardType">
                  <el-option v-for="type in options.cardTypes" :key="type.id" :value="type.id"
                             :label="t('virtualCard.' + type.id)" />
                </el-select>
              </el-form-item>
              <el-form-item :label="t('virtualCard.prefix')">
                <el-select v-model="form.prefix">
                  <el-option v-for="prefix in availablePrefixes" :key="prefix" :value="prefix" :label="prefix" />
                </el-select>
              </el-form-item>
            </div>

            <section class="form-section" aria-labelledby="demo-profile-heading">
              <h3 id="demo-profile-heading">{{ t('virtualCard.profile') }}</h3>
              <div class="form-grid profile-controls">
                <el-form-item :label="t('virtualCard.country')">
                  <el-select v-model="form.country" filterable :placeholder="t('virtualCard.selectCountry')">
                    <el-option v-for="country in options.countries" :key="country" :value="country"
                               :label="countryName(country)" />
                  </el-select>
                </el-form-item>
                <el-form-item v-if="form.country" :label="t('virtualCard.area')">
                  <el-select v-model="form.area" filterable>
                    <el-option value="any" :label="t('virtualCard.anyArea')" />
                    <template v-if="form.country === 'US'">
                      <el-option-group v-for="group in stateGroups" :key="group.label" :label="t(group.label)">
                        <el-option v-for="{ id } in group.regions" :key="id" :value="id" :label="areaName(id)" />
                      </el-option-group>
                    </template>
                    <template v-else>
                      <el-option v-for="{ id } in availableRegions" :key="id" :value="id" :label="areaName(id)" />
                    </template>
                  </el-select>
                </el-form-item>
                <el-button native-type="button" :disabled="!form.country" :loading="busy === 'profile'"
                           @click="generateProfile">
                  {{ t(profile ? 'virtualCard.regenerate' : 'virtualCard.generate') }}
                </el-button>
              </div>
              <p v-if="selectedWithoutStateTax" class="state-filter-hint muted">
                {{ t('virtualCard.stateTaxHint') }}
              </p>
              <dl v-if="profile" class="profile-data">
                <div>
                  <dt>{{ t('virtualCard.fullName') }}</dt>
                  <dd>{{ profile.fullName || profile.username }}</dd>
                </div>
                <div v-if="profile.gender">
                  <dt>{{ t('virtualCard.gender') }}</dt>
                  <dd>{{ t('virtualCard.genders.' + profile.gender) }}</dd>
                </div>
                <div v-if="profile.phone">
                  <dt>{{ t('virtualCard.phone') }}</dt>
                  <dd>{{ profile.phone }}</dd>
                </div>
                <div>
                  <dt>{{ t('virtualCard.address') }}</dt>
                  <dd>
                    {{ profile.address.line1 }}<br>
                    {{ profileLocality }}<br>
                    {{ countryName(profile.address.country) }}
                  </dd>
                </div>
              </dl>
            </section>

            <section class="form-section" aria-labelledby="virtual-card-transaction-heading">
              <h3 id="virtual-card-transaction-heading">{{ t('virtualCard.transaction') }}</h3>
              <el-form-item :label="t('virtualCard.funding')">
                <el-radio-group v-model="form.fundingMode">
                  <el-radio-button value="free">{{ t('virtualCard.zeroAmount') }}</el-radio-button>
                  <el-radio-button value="custom">{{ t('virtualCard.customAmount') }}</el-radio-button>
                </el-radio-group>
              </el-form-item>
              <el-form-item v-if="form.fundingMode === 'custom'" :label="t('virtualCard.customAmount')">
                <div class="custom-amount">
                  <el-input-number v-model="form.customAmount" :min="0.01" :max="options.maxAmountCents / 100"
                                   :precision="2" controls-position="right" />
                  <span class="muted">{{ t('virtualCard.amountRange', {
                    minimum: formatAmount(1), maximum: formatAmount(options.maxAmountCents)
                  }) }}</span>
                </div>
              </el-form-item>
              <el-form-item :label="t('virtualCard.paymentMethod')">
                <el-select v-model="form.paymentMethod">
                  <el-option v-for="method in options.paymentMethods" :key="method" :value="method"
                             :label="t('virtualCard.methods.' + method)" />
                </el-select>
              </el-form-item>
            </section>

            <el-alert v-if="actionError" :title="t(actionError)" type="error" :closable="false" show-icon />
            <div class="form-footer">
              <span>{{ t('virtualCard.funding') }} <strong>{{ formatAmount(amountCents) }}</strong></span>
              <el-button type="primary" native-type="submit" :disabled="!canIssue" :loading="busy === 'issue'">
                {{ t('virtualCard.submit') }}
              </el-button>
            </div>
          </el-form>
        </el-card>

        <el-card shadow="never">
          <template #header>
            <div class="result-header">
              <h2 class="card-heading">{{ t('virtualCard.result') }}</h2>
              <el-tag size="small" effect="plain" :type="cardDetails ? 'success' : 'info'" role="status">
                {{ t(cardStatus) }}
              </el-tag>
            </div>
          </template>
          <div class="card-preview">
            <div class="preview-header">
              <Icon icon="fluent:payment-24-regular" width="22" height="22" />
              <span v-if="issuedCard" class="card-countdown" :class="{ expired: !cardDetails }">
                {{ t('virtualCard.remainingDisplay') }} <strong>{{ countdownLabel }}</strong>
              </span>
              <el-tag size="small" type="info" effect="plain">{{ t('virtualCard.demo') }}</el-tag>
            </div>
            <dl class="card-data">
              <div class="number-field">
                <dt>{{ t('virtualCard.cardNumber') }}</dt>
                <dd class="card-number">{{ displayedNumber }}</dd>
              </div>
              <div>
                <dt>{{ t('virtualCard.expiry') }}</dt>
                <dd>{{ cardDetails?.expiry ?? '—' }}</dd>
              </div>
              <div>
                <dt>CVV</dt>
                <dd>{{ cardDetails?.cvv ?? '—' }}</dd>
              </div>
            </dl>
          </div>
          <el-descriptions v-if="issuedCard" class="receipt" :column="1" size="small" border>
            <el-descriptions-item :label="t('virtualCard.reference')">{{ issuedCard.reference }}</el-descriptions-item>
            <el-descriptions-item :label="t('virtualCard.cardType')">{{ t('virtualCard.' + issuedCard.cardType) }}</el-descriptions-item>
            <el-descriptions-item :label="t('virtualCard.funding')">{{ formatAmount(issuedCard.amountCents) }}</el-descriptions-item>
            <el-descriptions-item :label="t('virtualCard.paymentMethod')">
              {{ t('virtualCard.methods.' + issuedCard.paymentMethod) }}
            </el-descriptions-item>
          </el-descriptions>
          <p v-else class="result-hint muted">{{ t('virtualCard.resultHint') }}</p>
        </el-card>
      </div>

      <p class="development muted">{{ t('virtualCard.development') }}</p>
    </main>
  </el-scrollbar>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Icon } from '@iconify/vue';
import { generateVirtualCardProfile, simulateVirtualCardIssue, virtualCardOptions } from '@/request/virtual-card.js';

const { t, locale } = useI18n();
const options = ref(null);
const loadFailed = ref(false);
const actionError = ref('');
const busy = ref('');
const profile = ref(null);
const issuedCard = ref(null);
const cardDetails = ref(null);
const remainingSeconds = ref(0);
const displayDurationMs = 60 * 60 * 1000;
let expiresAt = 0;
let countdownTimer;
let unmounted = false;
const form = reactive({
  cardType: '',
  prefix: '',
  country: '',
  area: 'any',
  fundingMode: 'free',
  customAmount: null,
  paymentMethod: '',
});

const availablePrefixes = computed(() =>
  options.value?.cardTypes.find(({ id }) => id === form.cardType)?.prefixes ?? []
);
const availableRegions = computed(() => options.value?.regionsByCountry?.[form.country] ?? []);
const stateGroups = computed(() => [
  { label: 'virtualCard.noStateSalesTax', regions: availableRegions.value.filter(region => region.noStateSalesTax) },
  { label: 'virtualCard.withStateSalesTax', regions: availableRegions.value.filter(region => !region.noStateSalesTax) },
]);
const selectedWithoutStateTax = computed(() => form.country === 'US' &&
  availableRegions.value.some(region => region.id === form.area && region.noStateSalesTax));
const amountCents = computed(() => {
  if (form.fundingMode === 'free') return 0;
  if (!Number.isFinite(form.customAmount)) return null;
  return Math.round(form.customAmount * 100);
});
const canIssue = computed(() => Boolean(
  options.value &&
  availablePrefixes.value.includes(form.prefix) &&
  profile.value?.address.country === form.country &&
  options.value.paymentMethods.includes(form.paymentMethod) &&
  amountCents.value !== null &&
  amountCents.value >= (form.fundingMode === 'free' ? 0 : 1) &&
  amountCents.value <= options.value.maxAmountCents
));
const countryNames = computed(() => new Intl.DisplayNames(locale.value, { type: 'region' }));
const moneyFormat = computed(() => new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'USD' }));
const profileLocality = computed(() => {
  const address = profile.value?.address;
  if (!address) return '';
  const { country, locality, region, postalCode } = address;
  if (country === 'DE') return postalCode + ' ' + locality;
  return [locality, region, postalCode].filter(Boolean).join(' ');
});
const displayedNumber = computed(() => cardDetails.value
  ? cardDetails.value.number.match(/.{4}/g).join(' ')
  : '•••• •••• •••• ••••');
const cardStatus = computed(() => {
  if (!issuedCard.value) return 'virtualCard.pending';
  return cardDetails.value ? 'virtualCard.complete' : 'virtualCard.displayExpired';
});
const countdownLabel = computed(() => {
  const seconds = remainingSeconds.value;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return [hours, minutes, seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
});

function updateCountdown() {
  if (!expiresAt) return;
  remainingSeconds.value = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
  if (!remainingSeconds.value) {
    cardDetails.value = null;
    expiresAt = 0;
    clearInterval(countdownTimer);
  }
}

function clearCardResult() {
  clearInterval(countdownTimer);
  expiresAt = 0;
  remainingSeconds.value = 0;
  cardDetails.value = null;
  issuedCard.value = null;
}

function showCardResult({ number, expiry, cvv, ...receipt }) {
  cardDetails.value = { number, expiry, cvv };
  issuedCard.value = receipt;
  expiresAt = Date.now() + displayDurationMs;
  updateCountdown();
  countdownTimer = setInterval(updateCountdown, 1000);
}

function countryName(code) {
  return countryNames.value.of(code) || code;
}

function areaName(id) {
  const label = t(['virtualCard.regions', form.country, id].join('.'));
  return form.country === 'US' || form.country === 'CA' ? label + ' (' + id + ')' : label;
}

function formatAmount(cents) {
  return cents === null ? '—' : moneyFormat.value.format(cents / 100);
}

async function loadOptions() {
  loadFailed.value = false;
  try {
    const data = await virtualCardOptions();
    form.cardType = data.cardTypes[0].id;
    form.paymentMethod = data.paymentMethods[0];
    options.value = data;
  } catch {
    loadFailed.value = true;
  }
}

async function generateProfile() {
  if (busy.value || !form.country) return;
  busy.value = 'profile';
  actionError.value = '';
  try {
    const generated = await generateVirtualCardProfile(form.country, form.area);
    if (!generated?.address?.area || generated.address.country !== form.country ||
        (form.area !== 'any' && generated.address.area !== form.area)) {
      throw new Error('Generated address does not match the selected area');
    }
    profile.value = generated;
    clearCardResult();
  } catch {
    actionError.value = 'virtualCard.profileFailed';
  } finally {
    busy.value = '';
  }
}

async function issueCard() {
  if (busy.value || !canIssue.value) return;
  busy.value = 'issue';
  actionError.value = '';
  clearCardResult();
  try {
    const card = await simulateVirtualCardIssue({
      cardType: form.cardType,
      prefix: form.prefix,
      country: form.country,
      username: profile.value.username,
      amountCents: amountCents.value,
      paymentMethod: form.paymentMethod,
    });
    if (!unmounted) showCardResult(card);
  } catch {
    actionError.value = 'virtualCard.issueFailed';
  } finally {
    busy.value = '';
  }
}

watch(() => form.cardType, () => { form.prefix = availablePrefixes.value[0] || ''; });
watch(() => form.country, () => { form.area = 'any'; });
watch(() => [form.country, form.area], () => { profile.value = null; });
watch(form, () => {
  clearCardResult();
  actionError.value = '';
});
onMounted(() => {
  document.addEventListener('visibilitychange', updateCountdown);
  void loadOptions();
});
onBeforeUnmount(() => {
  unmounted = true;
  clearCardResult();
  document.removeEventListener('visibilitychange', updateCountdown);
});
</script>

<style scoped lang="scss">
.virtual-card-page {
  height: 100%;
  min-width: 0;
  container-type: inline-size;
}

.page-content { padding: 16px; }

.card-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr);
  gap: 14px;
  align-items: start;
}

.el-card { min-width: 0; border-radius: 8px; }
.el-card :deep(.el-card__header) { padding: 10px 16px; }
.el-card :deep(.el-card__body) { padding: 16px; }
.card-heading { margin: 0; font-size: 15px; }
.result-header, .preview-header, .form-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
}

.form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.el-form-item { margin-bottom: 12px; }
.el-select { width: 100%; }
.form-section { padding-top: 12px; border-top: 1px solid var(--el-border-color-lighter); }
.form-section + .form-section { margin-top: 12px; }
.form-section h3 { margin: 0 0 12px; font-size: 14px; }
.profile-controls { align-items: end; }
.profile-controls > .el-button { grid-column: 1 / -1; margin-bottom: 12px; width: 100%; white-space: normal; height: auto; min-height: 32px; }
.state-filter-hint { margin: 0 0 12px; }
.custom-amount { display: grid; gap: 4px; }
.form-footer { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--el-border-color-lighter); }
.form-footer > .el-button { margin-inline-start: auto; }

.profile-data, .card-preview {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-fill-color-lighter);
}

.profile-data { display: grid; gap: 8px; margin: 0; padding: 10px 12px; }
.profile-data dd { overflow-wrap: anywhere; }
.card-preview { padding: 14px; }
.preview-header { color: var(--el-color-primary); }
.card-countdown {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-inline-start: auto;
  padding: 4px 8px;
  border-radius: 6px;
  color: var(--el-color-success-dark-2);
  background: var(--el-color-success-light-9);
  font-size: 12px;
}
.card-countdown strong { font-variant-numeric: tabular-nums; }
.card-countdown.expired { color: var(--el-color-danger); background: var(--el-color-danger-light-9); }
.card-data { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 16px 0 0; }
.number-field { grid-column: 1 / -1; }
dt, .muted { color: var(--el-text-color-secondary); font-size: 12px; }
dd { margin: 4px 0 0; font-size: 14px; }
.card-data dd { font-family: ui-monospace, monospace; font-variant-numeric: tabular-nums; }
.card-data .card-number { font-size: clamp(15px, 2.6cqi, 21px); font-weight: 600; overflow-wrap: anywhere; }
.receipt, .result-hint { margin: 12px 0 0; }
.development { margin: 20px 0 4px; text-align: center; }

@container (max-width: 760px) {
  .card-layout { grid-template-columns: minmax(0, 1fr); }
}

@container (max-width: 460px) {
  .form-grid { grid-template-columns: minmax(0, 1fr); gap: 0; }
  .form-footer > .el-button { width: 100%; }
}
</style>
