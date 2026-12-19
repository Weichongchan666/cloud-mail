<template>
  <el-card shadow="never" class="market-card">
    <template #header>
      <div class="market-heading">
        <div class="market-heading-label">
          <span>{{ t('sms.market.title') }}</span>
          <el-tag v-if="demo" size="small" type="info">{{ t('sms.demo') }}</el-tag>
        </div>
        <div class="market-actions">
          <el-button text :loading="catalogLoading || rankingLoading" :disabled="locked" @click="refreshMarket">
            {{ t('sms.market.reloadCatalog') }}
          </el-button>
        </div>
      </div>
    </template>

    <Teleport to="#sms-ranking-target" defer>
      <section class="ranking-module" :aria-label="t('sms.market.rankingTitle')">
      <div class="ranking-heading">
        <div>
          <h3 class="section-title">{{ t('sms.market.rankingTitle') }}</h3>
          <p class="ranking-subtitle">{{ t('sms.market.rankingHint') }}</p>
        </div>
        <span v-if="rankingUpdatedAt" class="market-hint">{{ t('sms.market.rankingUpdated', { time: rankingUpdatedAt }) }}</span>
      </div>
      <el-alert v-if="rankingError" class="ranking-error" type="info" :closable="false" :title="rankingError" show-icon />
      <div class="ranking-grid">
        <section class="ranking-panel">
          <div class="ranking-panel-heading">
            <strong>{{ t('sms.market.serviceRank') }}</strong>
            <span>{{ t('sms.market.serviceRankHint') }}</span>
          </div>
          <button v-for="(item, index) in serviceRanking.slice(0, 8)" :key="`service-${item.service}`" type="button"
                  class="ranking-row" :disabled="locked" @click="openRanked(item)">
            <span class="ranking-number">{{ index + 1 }}</span>
            <Icon v-if="serviceIcon(findService(item.service))" class="ranking-service-icon"
                  :icon="serviceIcon(findService(item.service))" width="21" height="21" />
            <span v-else class="ranking-service-icon service-mark">{{ serviceInitial(findService(item.service)) }}</span>
            <span class="ranking-name">
              <strong>{{ findService(item.service)?.name || item.service.toUpperCase() }}</strong>
              <small>{{ countryFlag(findCountry(item.country)) }} {{ countryName(findCountry(item.country)) }}</small>
            </span>
            <span class="ranking-value">
              <strong>{{ formatPrice(item.price) }}</strong>
              <small>{{ t('sms.market.stockShort', { count: formatCount(item.available) }) }}</small>
            </span>
            <span class="ranking-arrow">↗</span>
          </button>
          <p v-if="!rankingLoading && !serviceRanking.length && !rankingError" class="ranking-empty">{{ t('sms.market.noRanking') }}</p>
          <el-skeleton v-if="rankingLoading && !serviceRanking.length" :rows="3" animated />
        </section>

        <section class="ranking-panel">
          <div class="ranking-panel-heading">
            <strong>{{ t('sms.market.lowPriceRank') }}</strong>
            <span>{{ t('sms.market.lowPriceRankHint') }}</span>
          </div>
          <button v-for="(item, index) in lowPriceRanking.slice(0, 8)" :key="`price-${item.service}-${item.country}`" type="button"
                  class="ranking-row" :disabled="locked" @click="openRanked(item)">
            <span class="ranking-number">{{ index + 1 }}</span>
            <Icon v-if="serviceIcon(findService(item.service))" class="ranking-service-icon"
                  :icon="serviceIcon(findService(item.service))" width="21" height="21" />
            <span v-else class="ranking-service-icon service-mark">{{ serviceInitial(findService(item.service)) }}</span>
            <span class="ranking-name">
              <strong>{{ findService(item.service)?.name || item.service.toUpperCase() }}</strong>
              <small>{{ countryFlag(findCountry(item.country)) }} {{ countryName(findCountry(item.country)) }}</small>
            </span>
            <span class="ranking-value">
              <strong>{{ formatPrice(item.price) }}</strong>
              <small>{{ t('sms.market.stockShort', { count: formatCount(item.available) }) }}</small>
            </span>
            <span class="ranking-arrow">↗</span>
          </button>
          <p v-if="!rankingLoading && !lowPriceRanking.length && !rankingError" class="ranking-empty">{{ t('sms.market.noRanking') }}</p>
          <el-skeleton v-if="rankingLoading && !lowPriceRanking.length" :rows="3" animated />
        </section>
      </div>
      </section>
    </Teleport>

    <section class="market-selection" :aria-label="t('sms.market.selectionTitle')">
    <div class="selection-heading">
      <h3 class="section-title">{{ t('sms.market.selectionTitle') }}</h3>
      <span class="market-hint">{{ t('sms.market.selectionHint') }}</span>
    </div>
    <el-alert v-if="catalogError" class="selection-alert" type="error" :closable="false" :title="catalogError" show-icon />
    <el-form label-position="top" class="market-filters selection-filters" @submit.prevent="loadQuote">
      <el-form-item :label="t('sms.market.service')">
        <el-select v-model="service" filterable :loading="catalogLoading" :disabled="locked" :placeholder="t('sms.market.selectService')">
          <template #prefix>
            <Icon v-if="selectedService && serviceIcon(selectedService)" class="select-prefix service-prefix" :icon="serviceIcon(selectedService)" />
            <span v-else-if="selectedService" class="select-prefix service-prefix service-mark">{{ serviceInitial(selectedService) }}</span>
          </template>
          <el-option v-for="item in services" :key="item.id" :label="serviceLabel(item)" :value="item.id">
            <span class="select-option">
              <Icon v-if="serviceIcon(item)" class="service-icon" :icon="serviceIcon(item)" width="21" height="21" />
              <span v-else class="service-icon service-mark">{{ serviceInitial(item) }}</span>
              <span class="option-name">{{ item.name }}</span>
              <span class="option-code">{{ item.id.toUpperCase() }}</span>
            </span>
          </el-option>
        </el-select>
      </el-form-item>
      <el-form-item :label="t('sms.market.country')">
        <el-select v-model="country" filterable :loading="catalogLoading" :disabled="locked" :placeholder="t('sms.market.selectCountry')">
          <template #prefix><span v-if="selectedCountry" class="select-prefix country-prefix">{{ countryFlag(selectedCountry) }}</span></template>
          <el-option v-for="item in countries" :key="item.id" :label="countryLabel(item)" :value="item.id">
            <span class="select-option">
              <span class="country-flag">{{ countryFlag(item) }}</span>
              <span class="option-name">{{ countryName(item) }}</span>
              <span class="option-code">#{{ item.id }}</span>
            </span>
          </el-option>
        </el-select>
      </el-form-item>
      <el-button native-type="submit" type="primary" :loading="operation === 'quote'"
                 :disabled="!hasSelection || (locked && operation !== 'quote')">
        {{ t('sms.market.quote') }}
      </el-button>
    </el-form>

    <div class="quote-panel">
      <el-alert v-if="feedback" :type="feedback.type" :title="feedback.message" show-icon :closable="false" />

      <el-form v-if="quote" label-position="top" class="purchase-form" @submit.prevent="confirmPurchase">
        <div ref="quoteSummary" class="quote-summary" role="status">
          <el-tag>{{ t('sms.market.standardQuote', { price: formatPrice(selectedQuote.defaultPrice) }) }}</el-tag>
          <el-tag type="info">{{ t('sms.market.minimumQuote', { price: formatPrice(selectedQuote.minimumPrice) }) }}</el-tag>
          <el-tag type="info">{{ t('sms.market.stock', { count: formatCount(selectedQuote.available) }) }}</el-tag>
          <span class="market-hint">{{ t(demo ? 'sms.market.sampleQuote' : 'sms.market.liveQuote', { time: quotedAt }) }}</span>
        </div>

        <section class="quote-details" tabindex="0" :aria-label="t('sms.market.quoteDetails')">
          <el-form-item v-if="quote.operatorOffers?.length" :label="t('sms.market.operator')">
            <el-select v-model="operator" :disabled="locked" :placeholder="t('sms.market.anyOperator')">
              <el-option value="" :label="t('sms.market.anyOperator')" />
              <el-option v-for="item in quote.operatorOffers" :key="item.id" :label="item.id" :value="item.id" />
            </el-select>
          </el-form-item>

          <div v-if="selectedQuote.tiers.length" class="market-tiers">
            <el-table :data="selectedQuote.tiers" size="small" stripe>
              <el-table-column :label="t('sms.market.unitPrice')" min-width="125">
                <template #default="{ row }">{{ formatPrice(row.price) }}</template>
              </el-table-column>
              <el-table-column :label="t('sms.market.available')" min-width="110">
                <template #default="{ row }">{{ formatCount(row.available) }}</template>
              </el-table-column>
              <el-table-column align="right" min-width="120">
                <template #default="{ row }">
                  <el-button size="small" native-type="button" :type="priceMode === 'tier' && tierPrice === row.price ? 'primary' : 'default'"
                             :disabled="locked || row.available === 0 || !priceInput(row.price)" @click="selectTier(row)">
                    {{ t(priceMode === 'tier' && tierPrice === row.price ? 'sms.market.selectedTier' : 'sms.market.selectTier') }}
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>

          <div class="purchase-fields">
            <el-form-item :label="t('sms.market.pricing')">
              <el-select v-model="priceMode" :disabled="locked">
                <el-option value="standard" :label="t('sms.market.standard')" :disabled="!priceInput(selectedQuote.defaultPrice)" />
                <el-option value="tier" :label="t('sms.market.fixed')" :disabled="tierPrice === null" />
                <el-option value="custom" :label="t('sms.market.custom')" />
              </el-select>
            </el-form-item>
            <el-form-item v-if="priceMode === 'custom'" :label="t('sms.market.customLimit')">
              <el-input v-model.trim="customPrice" inputmode="decimal" placeholder="0.0500" maxlength="11" :disabled="locked">
                <template #append>USD</template>
              </el-input>
            </el-form-item>
            <el-form-item :label="t('sms.market.quantity')">
              <el-input-number v-model="amount" :min="1" :max="10" :precision="0" :disabled="locked" />
            </el-form-item>
          </div>
          <p v-if="purchaseHint" class="market-hint">{{ purchaseHint }}</p>
        </section>

        <div class="purchase-actions">
          <span>{{ t('sms.market.totalCap', { price: formatPrice(totalCap) }) }}</span>
          <el-button native-type="submit" type="primary" :loading="operation === 'purchase'"
                     :disabled="!canPurchase || (locked && operation !== 'purchase')">
            {{ t(demo ? 'sms.market.demoPurchase' : 'sms.market.buy') }}
          </el-button>
        </div>
      </el-form>
    </div>
    </section>

  </el-card>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { ElMessageBox } from 'element-plus';
import { Icon } from '@iconify/vue';
import { useI18n } from 'vue-i18n';
import { smsCatalog, smsLeaderboard, smsPurchase, smsQuote } from '@/request/sms.js';

const props = defineProps({ demo: Boolean, revision: String, disabled: Boolean });
const emit = defineEmits(['busy', 'purchased', 'settings-changed']);
const { t, locale } = useI18n();
const catalogLoading = ref(false);
const catalogError = ref('');
const catalogReady = ref(false);
const services = ref([]);
const countries = ref([]);
const serviceRanking = ref([]);
const lowPriceRanking = ref([]);
const rankingLoading = ref(false);
const rankingError = ref('');
const rankingUpdatedAt = ref('');
const service = ref('');
const country = ref(null);
const operation = ref('');
const feedback = ref(null);
const quote = ref(null);
const quoteSummary = ref(null);
const operator = ref('');
const quotedAt = ref('');
const priceMode = ref('standard');
const tierPrice = ref(null);
const customPrice = ref('');
const amount = ref(1);
let catalogRequest = 0;
let rankingRequest = 0;
let unmounted = false;

const locked = computed(() => props.disabled || Boolean(operation.value));
const hasSelection = computed(() => Boolean(service.value) && Number.isInteger(country.value));
const selectedService = computed(() => services.value.find(({ id }) => id === service.value));
const selectedCountry = computed(() => countries.value.find(({ id }) => id === country.value));
const selectedQuote = computed(() => quote.value?.operatorOffers?.find(({ id }) => id === operator.value) || quote.value);
const maxPrice = computed(() => {
  if (priceMode.value === 'standard') return priceInput(selectedQuote.value?.defaultPrice);
  if (priceMode.value === 'tier') return priceInput(tierPrice.value);
  const value = customPrice.value;
  return /^(0|[1-9]\d{0,5})(\.\d{1,4})?$/.test(value) && Number(value) >= 0.0067 ? value : '';
});
const totalCap = computed(() => maxPrice.value && Number.isInteger(amount.value)
  ? (Math.round(Number(maxPrice.value) * 10000) * amount.value) / 10000 : null);
const matchingStock = computed(() => {
  if (priceMode.value === 'standard') return selectedQuote.value?.defaultAvailable;
  if (priceMode.value === 'tier') return selectedQuote.value?.tiers.find(({ price }) => price === tierPrice.value)?.available;
  return selectedQuote.value?.available;
});
const canPurchase = computed(() => Boolean(quote.value && maxPrice.value && hasSelection.value) &&
  Number.isInteger(amount.value) && amount.value >= 1 && amount.value <= 10 &&
  (matchingStock.value == null || matchingStock.value >= amount.value) &&
  (selectedQuote.value.minimumPrice == null || Number(maxPrice.value) >= selectedQuote.value.minimumPrice));
const purchaseHint = computed(() => {
  if (priceMode.value === 'custom' && !maxPrice.value) return t('sms.market.validPrice');
  if (maxPrice.value && selectedQuote.value?.minimumPrice != null && Number(maxPrice.value) < selectedQuote.value.minimumPrice) {
    return t('sms.market.belowMinimum', { price: formatPrice(selectedQuote.value.minimumPrice) });
  }
  if (matchingStock.value != null && Number(amount.value) > matchingStock.value) return t('sms.market.lowStock');
  return '';
});

function priceInput(price) {
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0.0067 || price >= 1000000) return '';
  const rounded = price.toFixed(4);
  return Number(rounded) === price ? rounded : '';
}

function formatPrice(price) {
  return price == null ? '—' : `${new Intl.NumberFormat(locale.value, { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(price)} USD`;
}

function formatCount(count) {
  return count == null ? '—' : new Intl.NumberFormat(locale.value).format(count);
}

function serviceLabel(item) {
  return `${item.name} (${item.id})`;
}

const serviceIcons = {
  tg: 'logos:telegram', wa: 'logos:whatsapp-icon', go: 'logos:google', fb: 'logos:facebook',
  ig: 'logos:instagram-icon', tt: 'logos:tiktok-icon', tw: 'simple-icons:x', dc: 'logos:discord-icon',
  am: 'logos:amazon', ms: 'logos:microsoft-icon', oi: 'simple-icons:openai', vk: 'logos:vk',
  ok: 'logos:ok-ru', ub: 'logos:uber', nf: 'logos:netflix-icon', li: 'logos:linkedin-icon',
  sp: 'logos:spotify-icon', sn: 'logos:snapchat-icon', we: 'logos:wechat', al: 'logos:alipay',
};
const serviceNames = {
  telegram: 'logos:telegram', whatsapp: 'logos:whatsapp-icon', google: 'logos:google',
  facebook: 'logos:facebook', instagram: 'logos:instagram-icon', tiktok: 'logos:tiktok-icon',
  discord: 'logos:discord-icon', microsoft: 'logos:microsoft-icon', netflix: 'logos:netflix-icon',
  linkedin: 'logos:linkedin-icon', spotify: 'logos:spotify-icon', snapchat: 'logos:snapchat-icon',
  wechat: 'logos:wechat', alipay: 'logos:alipay', uber: 'logos:uber',
};
function serviceIcon(item) {
  const id = item?.id?.toLowerCase();
  if (serviceIcons[id]) return serviceIcons[id];
  const name = item?.name?.toLowerCase() || '';
  const key = Object.keys(serviceNames).find((brand) => name.includes(brand));
  return key ? serviceNames[key] : '';
}

function serviceInitial(item) {
  return item?.name?.trim()?.slice(0, 1)?.toUpperCase() || item?.id?.slice(0, 1)?.toUpperCase() || '•';
}

const countryCodes = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');
const displayNamesEn = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
const displayNamesZh = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['zh-CN'], { type: 'region' }) : null;
const countryAliases = { 'united states of america': 'US', 'russia': 'RU', 'south korea': 'KR', 'north korea': 'KP', 'turkey': 'TR', 'czech republic': 'CZ', 'ivory coast': 'CI', 'vietnam': 'VN', 'laos': 'LA', 'moldova': 'MD', 'bolivia': 'BO', 'tanzania': 'TZ', 'venezuela': 'VE', 'brunei': 'BN', 'syria': 'SY', 'taiwan': 'TW', 'hong kong': 'HK', 'macao': 'MO', 'macau': 'MO', 'palestine': 'PS', 'kosovo': 'XK', 'curacao': 'CW', 'cape verde': 'CV', 'swaziland': 'SZ', 'iran': 'IR', 'micronesia': 'FM', 'republic of the congo': 'CG', 'democratic republic of the congo': 'CD' };
const normalizeCountry = (name) => String(name || '').toLocaleLowerCase().replace(/[’']/g, '').replace(/[^a-z\p{L}\p{N}]+/gu, ' ').trim();
const countryCodeByName = new Map();
for (const code of countryCodes) {
  for (const name of [displayNamesEn?.of(code), displayNamesZh?.of(code)]) {
    const normalized = normalizeCountry(name);
    if (normalized) countryCodeByName.set(normalized, code);
  }
}
for (const [name, code] of Object.entries(countryAliases)) countryCodeByName.set(normalizeCountry(name), code);
function countryFlag(item) {
  const declaredCode = [item?.iso, item?.code, item?.countryCode].find((value) => typeof value === 'string' && /^[a-z]{2}$/i.test(value));
  const code = declaredCode?.toUpperCase() || countryCodeByName.get(normalizeCountry(item?.name)) || countryCodeByName.get(normalizeCountry(item?.nameZh));
  return code ? String.fromCodePoint(...[...code].map((letter) => 127397 + letter.charCodeAt(0))) : '🌐';
}

function countryName(item) {
  if (!item) return '—';
  return (locale.value.startsWith('zh') && item.nameZh) || item.name;
}

function countryLabel(item) {
  return `${countryName(item)} (${item.id})`;
}

function orderCountry(id) {
  const item = countries.value.find((item) => item.id === id);
  return item ? countryName(item) : id ?? '—';
}

function findService(id) {
  return services.value.find((item) => item.id === id);
}

function findCountry(id) {
  return countries.value.find((item) => item.id === id);
}

function selectTier(tier) {
  tierPrice.value = tier.price;
  priceMode.value = 'tier';
}

function messageFor(state) {
  if (state === 'settingsChanged') emit('settings-changed');
  return t(`sms.states.${state}`);
}

function fail(message) {
  feedback.value = { type: 'error', message };
}

function start(name) {
  operation.value = name;
  emit('busy', true);
}

function finish() {
  operation.value = '';
  emit('busy', false);
}

function resetQuote() {
  quote.value = null;
  operator.value = '';
  priceMode.value = 'standard';
  tierPrice.value = null;
  customPrice.value = '';
  feedback.value = null;
}

async function loadCatalog() {
  const request = ++catalogRequest;
  catalogLoading.value = true;
  catalogError.value = '';
  catalogReady.value = false;
  try {
    const data = await smsCatalog(props.revision);
    if (request !== catalogRequest || unmounted) return;
    if (data.state !== 'ok') {
      catalogError.value = messageFor(data.state);
      return;
    }
    services.value = [...data.services].sort((a, b) => Number(isAnyOtherService(a)) - Number(isAnyOtherService(b)));
    countries.value = data.countries;
    catalogReady.value = true;
    filterRankings();
    if (!services.value.some(({ id }) => id === service.value)) service.value = '';
    if (!countries.value.some(({ id }) => id === country.value)) country.value = null;
  } catch {
    if (request === catalogRequest && !unmounted) {
      catalogError.value = t('sms.requestFailed');
      serviceRanking.value = [];
      lowPriceRanking.value = [];
    }
  } finally {
    if (request === catalogRequest && !unmounted) catalogLoading.value = false;
  }
}

async function loadLeaderboard() {
  if (!props.revision || unmounted) return;
  const request = ++rankingRequest;
  rankingLoading.value = true;
  rankingError.value = '';
  try {
    const data = await smsLeaderboard(props.revision);
    if (request !== rankingRequest || unmounted) return;
    if (data.state !== 'ok') {
      rankingError.value = t(`sms.states.${data.state}`);
      serviceRanking.value = [];
      lowPriceRanking.value = [];
      return;
    }
    serviceRanking.value = data.serviceRanking || [];
    lowPriceRanking.value = data.lowPriceRanking || [];
    filterRankings();
    rankingUpdatedAt.value = new Date().toLocaleTimeString(locale.value);
  } catch {
    if (request === rankingRequest && !unmounted) rankingError.value = t('sms.requestFailed');
  } finally {
    if (request === rankingRequest) rankingLoading.value = false;
  }
}

function filterRankings() {
  if (!catalogReady.value || !services.value.length || !countries.value.length) return;
  const isVisible = (item) => {
    const serviceItem = findService(item.service);
    return serviceItem && !isAnyOtherService(serviceItem) && findCountry(item.country);
  };
  serviceRanking.value = serviceRanking.value.filter(isVisible);
  lowPriceRanking.value = lowPriceRanking.value.filter(isVisible);
}

function refreshMarket() {
  void loadCatalog();
  void loadLeaderboard();
}

async function openRanked(item) {
  if (locked.value || !findService(item.service) || !findCountry(item.country)) return;
  service.value = item.service;
  country.value = item.country;
  await nextTick();
  await loadQuote();
  await nextTick();
  quoteSummary.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function isAnyOtherService(item) {
  const label = item.name.toLowerCase().replace(/[^a-z]/g, '');
  return item.id.toLowerCase() === 'ot' || ['anyother', 'other', 'otherservices'].includes(label);
}

watch(() => props.revision, () => {
  catalogReady.value = false;
  services.value = [];
  countries.value = [];
  service.value = '';
  country.value = null;
  amount.value = 1;
  resetQuote();
  serviceRanking.value = [];
  lowPriceRanking.value = [];
  rankingUpdatedAt.value = '';
  void loadCatalog();
  void loadLeaderboard();
}, { immediate: true });
watch([service, country], resetQuote);
watch(operator, () => {
  priceMode.value = priceInput(selectedQuote.value?.defaultPrice) ? 'standard' : 'custom';
  tierPrice.value = null;
  customPrice.value = '';
});
onBeforeUnmount(() => { unmounted = true; });

async function loadQuote() {
  if (locked.value || !hasSelection.value) return;
  resetQuote();
  start('quote');
  try {
    const data = await smsQuote({ revision: props.revision, service: service.value, country: country.value });
    if (unmounted) return;
    if (data.state !== 'ok') return fail(messageFor(data.state));
    quote.value = data;
    quotedAt.value = new Date().toLocaleTimeString(locale.value);
    if (!priceInput(data.defaultPrice)) priceMode.value = 'custom';
  } catch {
    if (!unmounted) fail(t('sms.requestFailed'));
  } finally {
    finish();
  }
}

async function confirmPurchase() {
  if (locked.value || !canPurchase.value) return;
  const demoOrder = props.demo;
  const order = {
    revision: props.revision, service: service.value, country: country.value, amount: amount.value,
    maxPrice: maxPrice.value, fixedPrice: priceMode.value === 'tier', operator: operator.value,
  };
  if (!globalThis.crypto?.randomUUID) return fail(t('sms.market.secureOrigin'));
  start('confirm');
  feedback.value = null;
  try {
    await ElMessageBox.confirm(t(demoOrder ? 'sms.market.confirmDemo' : 'sms.market.confirmLive', {
      service: services.value.find(({ id }) => id === order.service)?.name || order.service,
      country: orderCountry(order.country), amount: order.amount,
      operator: order.operator || t('sms.market.anyOperator'),
      unit: formatPrice(Number(order.maxPrice)), total: formatPrice(totalCap.value),
    }), t('sms.market.confirmTitle'), {
      confirmButtonText: t(demoOrder ? 'sms.market.demoPurchase' : 'sms.market.buy'), cancelButtonText: t('cancel'),
      type: demoOrder ? 'info' : 'warning', closeOnClickModal: false,
    });
  } catch {
    finish();
    return;
  }
  if (unmounted) return;

  operation.value = 'purchase';
  try {
    const data = await smsPurchase({ ...order, confirmed: true, requestId: crypto.randomUUID() });
    if (unmounted) return;
    if (data.state !== 'ok') return fail(messageFor(data.state));
    emit('purchased', data.orders);
    feedback.value = {
      type: data.orders.length < order.amount ? 'warning' : 'success',
      message: t(data.orders.length < order.amount ? 'sms.market.partial' : 'sms.market.purchaseOk', {
        count: data.orders.length, amount: order.amount,
      }),
    };
    quote.value = null;
  } catch {
    if (!unmounted) fail(messageFor(demoOrder ? 'unknown' : 'purchaseUncertain'));
  } finally {
    finish();
  }
}
</script>

<style scoped lang="scss">
.market-card { border-radius: 8px; container-type: inline-size; }
.market-card :deep(.el-card__header) { padding: 10px 20px; }
.market-card :deep(.el-card__body) { padding-top: 16px; }
.market-heading, .market-heading-label, .market-actions, .quote-summary, .purchase-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 14px;
}
.market-heading { justify-content: space-between; font-weight: bold; }
.market-selection { min-width: 0; }
.selection-heading { display: grid; gap: 5px; margin-bottom: 14px; }
.selection-heading .market-hint { font-size: 11px; }
.selection-alert { margin-bottom: 12px; }
.section-title { margin: 0; color: var(--el-text-color-primary); font-size: 14px; font-weight: 700; }
.ranking-module { display: flex; flex: 1; flex-direction: column; width: 100%; min-width: 0; box-sizing: border-box; margin: 0; padding: 12px; border: 1px solid var(--el-border-color-lighter); border-radius: 9px; background: var(--el-fill-color-lighter); }
.ranking-heading, .ranking-panel-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.ranking-subtitle { margin: 4px 0 0; color: var(--el-text-color-secondary); font-size: 11px; }
.ranking-error { margin-top: 12px; }
.ranking-grid { display: grid; flex: 1; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: stretch; gap: 10px; margin-top: 12px; }
.ranking-panel { min-width: 0; padding: 10px; border: 1px solid var(--el-border-color-lighter); border-radius: 8px; background: var(--el-bg-color); }
.ranking-panel-heading { min-height: 26px; margin-bottom: 7px; }
.ranking-panel-heading strong { font-size: 12px; }
.ranking-panel-heading > span { color: var(--el-text-color-secondary); font-size: 10px; text-align: right; }
.ranking-row {
  display: flex;
  align-items: center;
  width: 100%;
  min-width: 0;
  gap: 6px;
  padding: 8px 4px;
  border: 0;
  border-top: 1px solid var(--el-border-color-extra-light);
  color: var(--el-text-color-primary);
  background: transparent;
  text-align: left;
  cursor: pointer;
}
.ranking-row:hover:not(:disabled) { border-radius: 6px; background: var(--el-fill-color-light); }
.ranking-row:disabled { cursor: default; opacity: .65; }
.ranking-number { width: 17px; flex: 0 0 17px; color: var(--el-text-color-secondary); font-size: 11px; font-weight: 700; text-align: center; }
.ranking-service-icon { display: inline-grid; width: 24px; height: 24px; flex: 0 0 24px; place-items: center; object-fit: contain; }
.ranking-name { display: grid; min-width: 0; flex: 1; gap: 3px; }
.ranking-name strong, .ranking-value strong { overflow: hidden; font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }
.ranking-name small, .ranking-value small { overflow: hidden; color: var(--el-text-color-secondary); font-size: 10px; text-overflow: ellipsis; white-space: nowrap; }
.ranking-value { display: grid; max-width: 95px; gap: 3px; text-align: right; }
.ranking-value strong { color: var(--el-color-primary); }
.ranking-arrow { color: var(--el-text-color-secondary); font-size: 14px; }
.ranking-empty { margin: 12px 0 4px; color: var(--el-text-color-secondary); font-size: 11px; }
.market-filters {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
  align-items: end;
  gap: 10px 15px;
  margin: 12px 0;
}
.selection-filters { grid-template-columns: repeat(2, minmax(0, 1fr)); margin: 0 0 12px; }
.market-filters :deep(.el-form-item), .purchase-form :deep(.el-form-item) { margin-bottom: 0; }
.market-filters :deep(.el-select) { width: 100%; }
.selection-filters :deep(.el-form-item) { margin-bottom: 12px; }
.selection-filters :deep(.el-form-item:only-child) { grid-column: 1 / -1; }
.selection-filters > .el-button { grid-column: 1 / -1; width: 100%; margin: 0; }
.quote-panel {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  block-size: clamp(220px, 36vh, 300px);
  gap: 8px;
  margin-top: 12px;
  padding: 10px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
}
.quote-panel > .el-alert { flex: none; }
.purchase-form { display: flex; flex: 1; flex-direction: column; min-block-size: 0; }
.purchase-fields { display: grid; gap: 12px; margin-top: 12px; }
.purchase-form :deep(.el-select), .purchase-form :deep(.el-input) { width: 100%; }
.purchase-form :deep(.el-input-number .el-input) { width: 100%; }
.quote-summary { flex: none; padding-bottom: 8px; }
.quote-details {
  flex: 1;
  min-block-size: 0;
  box-sizing: border-box;
  padding: 4px 4px 8px;
  overflow: auto;
  scrollbar-gutter: stable;
  scroll-padding-block: 8px;
}
.quote-details:focus-visible { outline: 2px solid var(--el-color-primary); outline-offset: -2px; }
.purchase-actions {
  flex: none;
  justify-content: space-between;
  margin-top: 8px;
  padding-top: 12px;
  border-top: 1px solid var(--el-border-color-lighter);
  font-weight: 600;
}
.purchase-actions > .el-button { margin-inline-start: auto; }
.market-tiers { margin-top: 12px; }
.market-hint { color: var(--el-text-color-secondary); font-size: 12px; }
.market-actions :deep(.el-button + .el-button) { margin-left: 0; }
.select-option { display: flex; align-items: center; gap: 10px; min-height: 34px; }
.service-icon, .country-flag { display: inline-grid; width: 28px; height: 28px; flex: 0 0 28px; place-items: center; border-radius: 9px; background: var(--el-fill-color-light); font-size: 16px; }
.service-icon { object-fit: contain; }
.service-mark { color: var(--el-color-primary); font-size: 14px; font-weight: 800; }
.country-flag { background: transparent; font-size: 21px; }
.option-name { min-width: 0; flex: 1; overflow: hidden; text-overflow: ellipsis; }
.option-code { color: var(--el-text-color-secondary); font-size: 10px; letter-spacing: .04em; }
.select-prefix { margin-right: 6px; }
.service-prefix { width: 18px; height: 18px; object-fit: contain; }
.country-prefix { font-size: 18px; }
.quote-summary :deep(.el-tag) { height: auto; min-height: 27px; padding: 4px 10px; border-radius: 7px; }
.market-tiers :deep(.el-table) { border-radius: 8px; }

@container (max-width: 425px) {
  .market-filters:not(.selection-filters) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .market-filters:not(.selection-filters) > .el-button { justify-self: start; }
  .selection-filters { grid-template-columns: minmax(0, 1fr); }
  .selection-filters > .el-button { grid-column: auto; }
}

@container sms-ranking (max-width: 540px) {
  .ranking-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
