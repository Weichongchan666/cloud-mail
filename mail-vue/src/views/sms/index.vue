<template>
  <el-scrollbar class="sms-page">
    <div class="sms-content">
      <section class="workflow-banner" :aria-label="$t('sms.market.workflow')">
        <div class="workflow-banner-heading">
          <div>
            <h2>{{ $t('sms.market.workflow') }}</h2>
            <p>{{ $t('sms.market.workflowSummary') }}</p>
          </div>
        </div>
        <div class="workflow-grid">
          <article v-for="(step, index) in workflowSteps" :key="step" class="workflow-step-card">
            <span class="workflow-number">{{ String(index + 1).padStart(2, '0') }}</span>
            <div class="workflow-copy">
              <strong>{{ $t(`sms.market.flow.${step}.title`) }}</strong>
              <p>{{ $t(`sms.market.flow.${step}.description`) }}</p>
            </div>
          </article>
        </div>
      </section>

      <div class="sms-purchase-column">
        <SmsMarket v-if="overview?.canOrder" :demo="overview.demo" :revision="overview.revision"
                   :disabled="querying || syncingOrders || Boolean(actionBusy) || actionDialogVisible" @busy="marketBusy = $event" @purchased="showPurchases" @settings-changed="loadOverview" />
        <el-card v-else shadow="never">
          <template #header><div class="card-heading">{{ $t('sms.market.title') }}</div></template>
          <el-skeleton v-if="loadingOverview" :rows="3" animated />
          <p v-else class="form-hint">{{ overviewError || $t('sms.states.catalogUnavailable') }}</p>
          <el-button v-if="overviewError" link type="primary" @click="loadOverview">{{ $t('sms.retry') }}</el-button>
        </el-card>

        <el-card shadow="never">
          <template #header>
            <div class="card-heading">
              <span>{{ $t('sms.orders') }}</span>
              <div class="order-heading-actions">
                <el-tag v-if="overview?.demo" type="info" size="small">{{ $t('sms.demo') }}</el-tag>
                <el-button v-if="overview?.canOrder" size="small" :loading="syncingOrders"
                           :disabled="isBusy && !syncingOrders" @click="loadActive">
                  {{ $t(overview?.canManageAllOrders ? 'sms.market.active' : 'sms.market.ownOrders') }}
                </el-button>
              </div>
            </div>
          </template>
          <el-form label-position="top" @submit.prevent="checkOrders">
            <el-form-item :label="$t('sms.ids')" :error="inputError">
              <el-input v-model="orderText" class="order-ids-input" type="textarea" resize="none" :rows="3" :maxlength="640" :disabled="isBusy"
                        :placeholder="$t('sms.idsPlaceholder')" spellcheck="false" />
              <span class="form-hint">{{ $t('sms.ordersHint') }}</span>
            </el-form-item>
            <div class="order-actions">
              <el-button type="primary" native-type="submit" :loading="querying" :disabled="marketBusy || syncingOrders || !overview">
                {{ $t('sms.search') }}
              </el-button>
              <el-checkbox v-model="autoRefresh" :disabled="!overview">{{ $t('sms.refresh') }}</el-checkbox>
            </div>
          </el-form>
          <el-alert v-if="batchError" show-icon :closable="false" type="error" :title="batchError" />
          <div v-if="orderBatch" class="order-batch">
            <div class="card-heading">
              <span>{{ $t(orderBatchTitle) }}</span>
              <el-button v-if="orderBatch.rows.length" size="small" :disabled="isBusy" @click="trackOrders(orderBatch.rows)">
                {{ $t('sms.market.trackBatch') }}
              </el-button>
            </div>
            <el-table :data="orderBatch.rows" :empty-text="$t('sms.market.noOrders')" size="small" max-height="250" stripe>
              <el-table-column prop="id" :label="$t('sms.ids')" min-width="92" />
              <el-table-column prop="phone" :label="$t('sms.phone')" min-width="126" />
              <el-table-column :label="$t(overview?.demo ? 'sms.market.unitPrice' : 'sms.market.paid')" min-width="100">
                <template #default="{ row }">{{ formatPrice(row.price) }}</template>
              </el-table-column>
              <el-table-column v-if="overview?.canOrder" :label="$t('sms.actions.title')" width="86" align="right">
                <template #default="{ row }"><OrderActions :row="row" :disabled="isBusy || actionDialogVisible" @command="runOrderAction" /></template>
              </el-table-column>
            </el-table>
          </div>
        </el-card>
      </div>

      <div class="sms-inbox-column">
        <section class="sms-ranking-column" :aria-label="$t('sms.market.rankingTitle')">
          <div id="sms-ranking-target"></div>
          <el-card v-if="!overview?.canOrder" shadow="never" class="ranking-fallback">
            <template #header><div class="card-heading">{{ $t('sms.market.rankingTitle') }}</div></template>
            <el-skeleton v-if="loadingOverview" :rows="4" animated />
            <p v-else class="form-hint">{{ overviewError || $t('sms.states.catalogUnavailable') }}</p>
          </el-card>
        </section>

        <div ref="resultsSection" class="sms-results-section">
          <el-card shadow="never" class="sms-results">
            <template #header>
              <div class="card-heading results-heading">
                <span>{{ $t('sms.results') }}</span>
                <span v-if="checkedAt" class="form-hint" role="status">
                  {{ $t('sms.summary', { count: rows.length, received: receivedCount, time: checkedAt }) }}
                </span>
              </div>
            </template>
            <el-alert v-if="queryError" class="query-error" show-icon :closable="false" type="error" :title="queryError" />
            <el-table :data="rows" class="sms-results-table" row-key="id" :empty-text="$t('sms.noResults')"
                      :scrollbar-tabindex="0" stripe size="small">
              <el-table-column prop="id" :label="$t('sms.ids')" min-width="88" show-overflow-tooltip />
              <el-table-column :label="$t('sms.phone')" min-width="116" show-overflow-tooltip>
                <template #default="{ row }">{{ row.phone || '—' }}</template>
              </el-table-column>
              <el-table-column :label="$t('sms.state')" min-width="112">
                <template #default="{ row }">
                  <el-tag :type="statusType(row.state)" effect="light" class="status-tag">{{ $t(`sms.states.${row.state}`) }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column :label="$t('sms.code')" min-width="86">
                <template #default="{ row }">
                  <el-tooltip v-if="row.smsText" :content="row.smsText" placement="top">
                    <span class="sms-code sms-code-tooltip">{{ displayCode(row) }}</span>
                  </el-tooltip>
                  <span v-else class="sms-code">{{ displayCode(row) }}</span>
                </template>
              </el-table-column>
              <el-table-column :label="$t('sms.countdown')" min-width="100">
                <template #default="{ row }">
                  <span v-if="row.state === 'received'" class="sms-countdown" :class="{ expired: remainingMs(row) === 0 }">
                    {{ countdownLabel(row) }}
                  </span>
                  <span v-else class="form-hint">—</span>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </div>
      </div>
    </div>
    <el-dialog v-model="actionDialogVisible" :title="$t('sms.actions.priceTitle')" width="min(460px, calc(100% - 32px))" append-to-body>
      <p class="action-dialog-hint">{{ $t(actionDialog.action === 'reactivate' ? 'sms.actions.reactivateHint' : 'sms.actions.prolongHint') }}</p>
      <el-form label-position="top">
        <el-form-item :label="$t('sms.actions.duration')">
          <el-select v-model="selectedDuration" style="width: 100%">
            <el-option v-for="option in actionOptions" :key="option.duration.value" :value="option.duration.value"
                       :label="`${option.duration.value} ${option.duration.unit} · ${formatPrice(option.price)}`" />
          </el-select>
        </el-form-item>
      </el-form>
      <el-alert v-if="actionError" type="error" show-icon :closable="false" :title="actionError" />
      <template #footer>
        <el-button :disabled="Boolean(actionBusy)" @click="actionDialogVisible = false">{{ $t('cancel') }}</el-button>
        <el-button type="primary" :loading="Boolean(actionBusy)" :disabled="!selectedDuration" @click="confirmPricedAction">
          {{ $t('sms.actions.continue') }}
        </el-button>
      </template>
    </el-dialog>
  </el-scrollbar>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useI18n } from 'vue-i18n';
import { smsActivationAction, smsActivationOptions, smsActive, smsOverview, smsStatuses } from '@/request/sms.js';
import SmsMarket from './market.vue';
import OrderActions from './order-actions.vue';

const { t, locale } = useI18n();
const overview = ref(null);
const loadingOverview = ref(true);
const overviewError = ref('');
const orderText = ref('');
const autoRefresh = ref(false);
const querying = ref(false);
const syncingOrders = ref(false);
const marketBusy = ref(false);
const orderBatch = ref(null);
const batchError = ref('');
const resultsSection = ref(null);
const isBusy = computed(() => querying.value || syncingOrders.value || marketBusy.value || loadingOverview.value || Boolean(actionBusy.value) || actionDialogVisible.value);
const inputError = ref('');
const queryError = ref('');
const checkedAt = ref('');
const rows = ref([]);
const actionBusy = ref('');
const actionDialogVisible = ref(false);
const actionOptions = ref([]);
const selectedDuration = ref(null);
const actionError = ref('');
const actionDialog = ref({ action: 'prolong', row: null });
const countdownNow = ref(Date.now());
const workflowSteps = ['select', 'configure', 'purchase', 'activate', 'receive'];
const orderBatchTitle = computed(() => {
  if (orderBatch.value?.source === 'purchase') return 'sms.market.purchased';
  return overview.value?.canManageAllOrders ? 'sms.market.activeList' : 'sms.market.ownOrders';
});
const receivedCount = computed(() => rows.value.filter(({ state }) => state === 'received').length);
const pendingRows = computed(() => rows.value.filter(({ state }) => state === 'waiting' || state === 'waitingRetry'));
const countdownStorageKey = 'cloud-mail.sms.received-at.v1';
let receivedAtById = readReceivedAt();
let refreshTimer;
let countdownTimer;
let unmounted = false;

function readReceivedAt() {
  try {
    const value = JSON.parse(localStorage.getItem('cloud-mail.sms.received-at.v1') || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}

function saveReceivedAt() {
  try { localStorage.setItem(countdownStorageKey, JSON.stringify(receivedAtById)); } catch { /* storage may be disabled */ }
}

function remainingMs(row) {
  const value = row.receivedAt || receivedAtById[row.id];
  const startedAt = typeof value === 'number' ? value : Date.parse(value || '');
  if (!Number.isFinite(startedAt) || startedAt <= 0) return 20 * 60 * 1000;
  return Math.max(0, startedAt + 20 * 60 * 1000 - countdownNow.value);
}

function countdownLabel(row) {
  const seconds = Math.ceil(remainingMs(row) / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function statusType(state) {
  if (state === 'received') return 'success';
  if (state === 'waiting' || state === 'waitingRetry') return 'warning';
  if (state === 'cancelled' || state === 'finished' || state === 'notQueried') return 'info';
  return 'danger';
}

function displayCode({ state, code }) {
  if (!code) return '—';
  if (state === 'waitingRetry') return t('sms.previousCode', { code });
  return state === 'received' ? code : '—';
}

function formatPrice(price) {
  return price == null ? '—' : `${new Intl.NumberFormat(locale.value, { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(price)} USD`;
}

async function runOrderAction(row, action) {
  if (!row?.id || isBusy.value || !overview.value?.canOrder) return;
  if (action === 'prolong' || action === 'reactivate') {
    actionBusy.value = `options:${row.id}`;
    actionError.value = '';
    try {
      const response = await smsActivationOptions({ revision: overview.value.revision, activationId: row.id, action });
      if (response.state !== 'ok') {
        actionError.value = t(`sms.states.${response.state}`);
        ElMessage.error(actionError.value);
        return;
      }
      if (!response.options?.length) {
        actionError.value = t('sms.actions.noOptions');
        ElMessage.warning(actionError.value);
        return;
      }
      actionDialog.value = { action, row };
      actionOptions.value = response.options;
      selectedDuration.value = response.options[0].duration.value;
      actionDialogVisible.value = true;
    } catch {
      actionError.value = t('sms.requestFailed');
      ElMessage.error(actionError.value);
    } finally {
      actionBusy.value = '';
    }
    return;
  }

  const messages = {
    cancel: overview.value.demo ? 'sms.actions.demoCancel' : 'sms.actions.confirmCancel',
    finish: overview.value.demo ? 'sms.actions.demoFinish' : 'sms.actions.confirmFinish',
    replace: overview.value.demo ? 'sms.actions.demoReplace' : 'sms.actions.confirmReplace',
  };
  actionBusy.value = `confirm:${row.id}`;
  try {
    await ElMessageBox.confirm(t(messages[action], { id: row.id, price: formatPrice(row.price) }), t('sms.actions.confirmTitle'), {
      confirmButtonText: t(action === 'cancel' ? 'sms.actions.cancel' : action === 'finish' ? 'sms.actions.finish' : 'sms.actions.replace'),
      cancelButtonText: t('cancel'), type: 'warning', closeOnClickModal: false,
    });
  } catch { actionBusy.value = ''; return; }
  actionBusy.value = '';
  await submitOrderAction(row, action);
}

async function confirmPricedAction() {
  const row = actionDialog.value.row;
  const action = actionDialog.value.action;
  const option = actionOptions.value.find(({ duration }) => duration.value === selectedDuration.value);
  if (!row || !option || actionBusy.value) return;
  try {
    await ElMessageBox.confirm(t(overview.value.demo ? 'sms.actions.confirmDemoPriced' : 'sms.actions.confirmPriced', {
      action: t(action === 'reactivate' ? 'sms.actions.reactivate' : 'sms.actions.prolong'),
      duration: option.duration.value, price: formatPrice(option.price),
    }), t('sms.actions.confirmTitle'), {
      confirmButtonText: t('sms.actions.continue'), cancelButtonText: t('cancel'), type: 'warning', closeOnClickModal: false,
    });
  } catch { return; }
  await submitOrderAction(row, action, option.duration.value);
}

async function submitOrderAction(row, action, duration) {
  actionBusy.value = `${action}:${row.id}`;
  actionError.value = '';
  let refreshActive = false;
  try {
    const response = await smsActivationAction({
      revision: overview.value.revision, activationId: row.id, action, duration, requestId: crypto.randomUUID(),
    });
    if (response.state !== 'ok') {
      const uncertain = ['timeout', 'networkError', 'unknown', 'duplicateAction', 'ownershipUncertain'].includes(response.state);
      const message = uncertain && response.state !== 'ownershipUncertain' ? 'sms.actions.uncertain' : `sms.states.${response.state}`;
      actionError.value = t(message);
      ElMessage(uncertain ? { type: 'warning', message: actionError.value, duration: 9000 } : { type: 'error', message: actionError.value });
      if (uncertain) actionDialogVisible.value = false;
      return;
    }
    const nextState = action === 'cancel' ? 'cancelled' : action === 'finish' ? 'finished' : row.state;
    rows.value = rows.value.map((item) => item.id !== row.id ? item : response.activation || { ...item, state: nextState });
    if (orderBatch.value) {
      orderBatch.value.rows = orderBatch.value.rows.map((item) => item.id !== row.id ? item : response.activation || { ...item, state: nextState });
    }
    actionDialogVisible.value = false;
    ElMessage.success(t('sms.actions.done'));
    refreshActive = true;
  } catch {
    actionError.value = t('sms.actions.uncertain');
    actionDialogVisible.value = false;
    ElMessage({ type: 'warning', message: actionError.value, duration: 9000 });
  } finally {
    actionBusy.value = '';
  }
  if (refreshActive && !unmounted) await loadActive();
}

function clearResults() {
  clearTimeout(refreshTimer);
  rows.value = [];
  checkedAt.value = '';
  inputError.value = '';
  queryError.value = '';
}

function scheduleRefresh() {
  clearTimeout(refreshTimer);
  if (!unmounted && overview.value && !isBusy.value && autoRefresh.value && pendingRows.value.length) {
    refreshTimer = setTimeout(() => queryOrders(pendingRows.value, true), 15000);
  }
}

watch(orderText, clearResults);
watch([autoRefresh, marketBusy], scheduleRefresh);
onMounted(loadOverview);
countdownTimer = setInterval(() => { countdownNow.value = Date.now(); }, 1000);
onBeforeUnmount(() => {
  unmounted = true;
  clearTimeout(refreshTimer);
  clearInterval(countdownTimer);
});

async function loadOverview() {
  loadingOverview.value = true;
  overviewError.value = '';
  try {
    const response = await smsOverview();
    if (unmounted) return;
    if (response.revision !== overview.value?.revision) {
      clearResults();
      autoRefresh.value = false;
      orderBatch.value = null;
      batchError.value = '';
      orderText.value = response.demo && response.canManageAllOrders ? '10001,+12025550101\n10002,+12025550102\n10003,+12025550103' : '';
    }
    overview.value = response;
  } catch {
    if (!unmounted) {
      overview.value = null;
      overviewError.value = t('sms.requestFailed');
    }
  } finally {
    loadingOverview.value = false;
  }
}

function readOrders() {
  const orders = new Map();
  for (const line of orderText.value.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const fields = line.trim().split(/[,，]/).map((field) => field.trim());
    const [id, phone = ''] = fields;
    if (fields.length > 2 || !/^\d{1,24}$/.test(id) || (phone && !/^\+?\d{5,20}$/.test(phone))) return null;
    if (!orders.has(id) || phone) orders.set(id, { id, phone });
  }
  return orders.size >= 1 && orders.size <= 10 ? [...orders.values()] : null;
}

function checkOrders() {
  inputError.value = '';
  queryError.value = '';
  const orders = readOrders();
  if (!orders) {
    inputError.value = t('sms.invalidOrders');
    return;
  }
  return queryOrders(orders, false);
}

async function trackOrders(purchased) {
  if (isBusy.value || !purchased?.length) return;
  orderText.value = purchased.slice(0, 10).map(({ id, phone }) => `${id},${phone}`).join('\n');
  await nextTick();
  await checkOrders();
  resultsSection.value?.scrollIntoView({ block: 'nearest' });
}

function showPurchases(purchased) {
  batchError.value = '';
  orderBatch.value = { source: 'purchase', rows: purchased };
}

async function loadActive() {
  if (isBusy.value || !overview.value?.canOrder) return;
  syncingOrders.value = true;
  batchError.value = '';
  clearTimeout(refreshTimer);
  try {
    const response = await smsActive(overview.value.revision);
    if (unmounted) return;
    if (response.state !== 'ok') {
      if (response.state === 'settingsChanged') await loadOverview();
      batchError.value = t(`sms.states.${response.state}`);
      return;
    }
    orderBatch.value = { source: 'active', rows: response.orders };
    if (overview.value.canManageAllOrders) {
      const activeById = new Map(response.orders.map((row) => [row.id, row]));
      rows.value = rows.value.map((row) => activeById.has(row.id) ? { ...row, ...activeById.get(row.id) } : row);
    }
  } catch {
    if (!unmounted) batchError.value = t('sms.requestFailed');
  } finally {
    syncingOrders.value = false;
    scheduleRefresh();
  }
}

async function queryOrders(orders, refresh) {
  if (isBusy.value || unmounted || !overview.value) return;
  querying.value = true;
  queryError.value = '';
  clearTimeout(refreshTimer);
  try {
    const response = await smsStatuses({ revision: overview.value.revision, activationIds: orders.map(({ id }) => id) });
    if (unmounted) return;
    if (response.state !== 'ok') {
      autoRefresh.value = false;
      if (response.state === 'settingsChanged') await loadOverview();
      queryError.value = t(`sms.states.${response.state}`);
      return;
    }
    const updates = new Map(response.rows.map((row) => [row.id, row]));
    const previousRows = new Map(rows.value.map((row) => [row.id, row]));
    let receivedAtChanged = false;
    rows.value = (refresh ? rows.value : orders).map((order) => {
      const update = updates.get(order.id);
      const merged = update ? { ...update, phone: order.phone } : order;
      if (merged.state !== 'received') return merged;
      const receivedValue = merged.receivedAt || previousRows.get(order.id)?.receivedAt || receivedAtById[order.id];
      const timestamp = (typeof receivedValue === 'number' ? receivedValue : Date.parse(receivedValue || '')) || Date.now();
      if (!receivedAtById[order.id]) {
        receivedAtById[order.id] = timestamp;
        receivedAtChanged = true;
      }
      return { ...merged, receivedAt: timestamp };
    });
    if (orderBatch.value) {
      orderBatch.value.rows = orderBatch.value.rows.map((order) => {
        const update = updates.get(order.id);
        return update ? { ...order, ...update, phone: order.phone || update.phone } : order;
      });
    }
    if (receivedAtChanged) saveReceivedAt();
    countdownNow.value = Date.now();
    checkedAt.value = new Date().toLocaleTimeString(locale.value);
    if (response.rows.some(({ state }) => state === 'connectionUnavailable' || state === 'rateLimited')) autoRefresh.value = false;
  } catch {
    if (!unmounted) {
      autoRefresh.value = false;
      queryError.value = t('sms.requestFailed');
    }
  } finally {
    querying.value = false;
    scheduleRefresh();
  }
}
</script>

<style scoped lang="scss">
.sms-page {
  --sms-entry-height: 80px;
  height: 100%;
  min-width: 0;
  container-type: inline-size;
}

.sms-content {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
  grid-template-areas:
    'workflow workflow'
    'purchase inbox'
    'purchase inbox';
  align-items: stretch;
  gap: 14px;
  padding: 16px;
}

.workflow-banner { grid-area: workflow; display: grid; gap: 14px; min-width: 0; padding: 18px 20px; border: 1px solid var(--el-border-color-lighter); border-radius: 10px; background: var(--el-bg-color); }
.workflow-banner-heading h2 { margin: 0; color: var(--el-text-color-primary); font-size: 17px; line-height: 1.3; }
.workflow-banner-heading p { margin: 5px 0 0; color: var(--el-text-color-secondary); font-size: 12px; }
.workflow-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
.workflow-step-card { display: flex; align-items: flex-start; gap: 9px; min-width: 0; min-height: 82px; padding: 12px 10px; border: 1px solid var(--el-border-color-lighter); border-radius: 8px; background: var(--el-fill-color-lighter); }
.workflow-number { display: grid; width: 27px; height: 27px; flex: 0 0 27px; place-items: center; border-radius: 50%; color: var(--el-color-primary); background: var(--el-color-primary-light-9); font-size: 10px; font-weight: 800; }
.workflow-copy { min-width: 0; }
.workflow-copy strong { display: block; margin: 3px 0 5px; color: var(--el-text-color-primary); font-size: 12px; }
.workflow-copy p { margin: 0; color: var(--el-text-color-secondary); font-size: 11px; line-height: 1.5; }
.sms-purchase-column,
.sms-inbox-column {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  grid-template-rows: subgrid;
  row-gap: 14px;
  min-width: 0;
}
.sms-purchase-column { grid-area: purchase; }
.sms-inbox-column { grid-area: inbox; }
.sms-ranking-column { display: flex; flex-direction: column; min-width: 0; container-name: sms-ranking; container-type: inline-size; }
.sms-ranking-column #sms-ranking-target { display: flex; flex: 1; min-width: 0; }
.sms-results-section { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }

.el-card { min-width: 0; border-radius: 8px; }
.el-card :deep(.el-card__header) { padding: 10px 16px; }
.el-card :deep(.el-card__body) { padding: 16px; }

.card-heading, .order-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 14px;
}

.card-heading { font-size: 15px; font-weight: bold; }
.order-heading-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
.order-ids-input :deep(.el-textarea__inner) { block-size: var(--sms-entry-height); }
.order-batch { margin-top: 14px; }
.order-batch .card-heading { margin-bottom: 8px; font-size: 13px; }

.form-hint {
  display: block;
  margin-top: 4px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  font-weight: 400;
  line-height: 1.5;
}

.query-error { margin-bottom: 12px; }
.sms-code { overflow-wrap: anywhere; font-family: monospace; }
.sms-countdown { display: inline-flex; min-width: 54px; justify-content: center; padding: 4px 7px; border-radius: 6px; color: var(--el-color-success-dark-2); background: var(--el-color-success-light-9); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; font-weight: 700; }
.sms-countdown.expired { color: var(--el-color-danger); background: var(--el-color-danger-light-9); }
.status-tag { height: auto; min-height: 24px; white-space: normal; line-height: 1.3; }
.sms-results-table :deep(.el-table__body-wrapper) { flex: none; block-size: var(--sms-entry-height); }
.sms-results-table :deep(.el-table__empty-block) { min-block-size: var(--sms-entry-height); }
.sms-results-table :deep(.el-table__empty-text) { width: 100%; line-height: 1.5; padding: 12px 0; }

@container (max-width: 875px) {
  .sms-content { grid-template-columns: minmax(0, 1fr); grid-template-areas: 'workflow' 'purchase' 'inbox'; gap: 13px; padding: 14px; }
  .workflow-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sms-purchase-column, .sms-inbox-column { grid-template-rows: auto auto; gap: 13px; }
}

@container (max-width: 480px) {
  .workflow-grid { grid-template-columns: minmax(0, 1fr); }
  .workflow-banner { padding: 15px; }
}
</style>
