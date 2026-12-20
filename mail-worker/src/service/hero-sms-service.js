const legacyEndpoint = 'https://hero-sms.com/stubs/handler_api.php';
const apiEndpoint = 'https://hero-sms.com/api/v1';

export const isHeroService = (value) => typeof value === 'string' && /^[a-z0-9]{2,4}$/.test(value) && value !== 'full';
export const isHeroCountry = (value) => Number.isInteger(value) && value >= 0 && value <= 999;
export const isHeroPrice = (value) => typeof value === 'string' && /^(0|[1-9]\d{0,5})(\.\d{1,4})?$/.test(value) && Number(value) >= 0.0067;
export const isHeroOperator = (value) => typeof value === 'string' && /^[a-z0-9_-]{1,40}$/i.test(value);

const demoServices = [
	{ id: 'tg', name: 'Telegram' },
	{ id: 'wa', name: 'WhatsApp' },
	{ id: 'dr', name: 'OpenAI' },
	{ id: 'oi', name: 'Tinder' },
	{ id: 'ot', name: 'Any other' },
];
const demoCountries = [
	{ id: 2, name: 'Kazakhstan', nameZh: '哈萨克斯坦' },
	{ id: 6, name: 'Indonesia', nameZh: '印度尼西亚' },
	{ id: 16, name: 'United Kingdom', nameZh: '英国' },
];

const rejections = new Map([
	['BAD_KEY', 'rejected'], ['BAD_API_KEY', 'rejected'], ['NO_BALANCE', 'insufficientBalance'], ['NO_NUMBERS', 'noStock'],
	['WRONG_MAX_PRICE', 'priceUnavailable'], ['BAD_MAX_PRICE', 'priceUnavailable'],
	['NO_ACTIVATIONS', 'noStock'],
]);

function responseState(httpStatus, json) {
	if (httpStatus === 401) return { state: 'rejected', httpStatus };
	if (httpStatus === 429) return { state: 'rateLimited', httpStatus };
	const reason = rejections.get(json?.title) || rejections.get(json?.code);
	if (reason && httpStatus < 500) return { state: reason, httpStatus };
	if (httpStatus < 200 || httpStatus >= 300) return { state: 'httpError', httpStatus };
	return json ? { state: 'ok', httpStatus } : { state: 'unknown', httpStatus };
}

async function requestJson(url, options = {}) {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 10000);
	try {
		const response = await fetch(url, { ...options, redirect: 'manual', signal: controller.signal });
		const json = response.status === 204 ? null : await response.json().catch(() => null);
		return response.status === 204 ? { state: 'ok', httpStatus: 204, json: null }
			: { ...responseState(response.status, json), json };
	} catch {
		return { state: controller.signal.aborted ? 'timeout' : 'networkError', httpStatus: null };
	} finally {
		clearTimeout(timer);
	}
}

function rest(path, apiKey, data, method = data ? 'POST' : 'GET') {
	const headers = { Authorization: `ApiKey ${apiKey}`, Accept: 'application/json' };
	if (!data) return requestJson(`${apiEndpoint}${path}`, { method, headers });
	return requestJson(`${apiEndpoint}${path}`, {
		method, headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(data),
	});
}

const publicStatus = ({ state, httpStatus }) => ({ state, httpStatus });

export async function heroCatalog(demo) {
	if (demo) return { state: 'ok', services: demoServices, countries: demoCountries };
	const [services, countries] = await Promise.all([
		requestJson(`${legacyEndpoint}?action=getServicesList`),
		requestJson(`${legacyEndpoint}?action=getCountries`),
	]);
	if (services.state !== 'ok') return publicStatus(services);
	if (countries.state !== 'ok') return publicStatus(countries);
	if (!Array.isArray(services.json.services) || !countries.json || typeof countries.json !== 'object') {
		return { state: 'unknown' };
	}
	return {
		state: 'ok',
		services: services.json.services.filter((item) => isHeroService(item?.code) && typeof item?.name === 'string')
			.map((item) => ({ id: item.code, name: item.name.slice(0, 120) })),
		countries: Object.values(countries.json)
			.filter((item) => isHeroCountry(item?.id) && item.visible !== 0 && typeof item.eng === 'string')
			.map((item) => ({ id: item.id, name: item.eng.slice(0, 100), nameZh: typeof item.chn === 'string' ? item.chn.slice(0, 100) : '' })),
	};
}

function isAnyOtherService(id, name) {
	const code = String(id || '').toLowerCase();
	const label = String(name || '').trim().toLowerCase().replace(/[^a-z]/g, '');
	return code === 'ot' || label === 'anyother' || label === 'other' || label === 'otherservices';
}

function displayPrice(value) {
	if (value === null || value === undefined || value === '') return null;
	const number = Number(value);
	return Number.isFinite(number) && number >= 0 ? number : null;
}

function count(value) {
	const number = Number(value);
	return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

function normalizeOffer(offer) {
	return {
		defaultPrice: displayPrice(offer.prices?.default),
		minimumPrice: displayPrice(offer.prices?.min),
		available: count(offer.counts?.total),
		defaultAvailable: count(offer.counts?.defaultPrice),
		tiers: Object.entries(offer.map || {}).map(([price, stock]) => ({ price: displayPrice(price), available: count(stock) }))
			.filter((tier) => tier.price !== null && tier.available !== null)
			.sort((a, b) => a.price - b.price),
	};
}

function demoOffer(price, available) {
	const first = Math.min(available, 24);
	const second = Math.min(available - first, 21);
	return normalizeOffer({
		prices: { default: price, min: price }, counts: { total: available, defaultPrice: first },
		map: { [price.toFixed(4)]: first, [(price + 0.015).toFixed(4)]: second, [(price + 0.030).toFixed(4)]: available - first - second },
	});
}

function normalizeOperators(response) {
	const operators = response.json?.data?.operators;
	if (response.state !== 'ok' || !operators || typeof operators !== 'object') return [];
	return Object.entries(operators).flatMap(([id, offers]) => {
		if (!isHeroOperator(id) || id === 'any' || !Array.isArray(offers)) return [];
		// Subtype 1 is the standard SMS activation offered by this checkout.
		const offer = offers.find((item) => item?.subtype === 1);
		return offer ? [{ id, ...normalizeOffer(offer) }] : [];
	});
}

export async function heroQuote(options) {
	const { apiKey, demo, service, country } = options;
	if (demo) {
		const basePrice = { 2: 0.045, 6: 0.022, 16: 0.075 }[country];
		if (!basePrice || !demoServices.some(({ id }) => id === service)) return { state: 'noStock' };
		const price = Number((basePrice + (service === 'wa' ? 0.01 : 0)).toFixed(4));
		return { state: 'ok', ...demoOffer(price, 57), operatorOffers: [
			{ id: 'demo-a', ...demoOffer(price, 37) },
			{ id: 'demo-b', ...demoOffer(Number((price + 0.015).toFixed(4)), 20) },
		] };
	}
	const params = new URLSearchParams({ services: service, countries: String(country) });
	const [response, operatorResponse] = await Promise.all([
		rest(`/activations/offers/sms?${params}`, apiKey),
		rest(`/activations/offers/sms/services/${service}/countries/${country}/operators`, apiKey),
	]);
	if (response.state !== 'ok') return publicStatus(response);
	if (!response.json.data || typeof response.json.data !== 'object') return { state: 'unknown', httpStatus: response.httpStatus };
	const offer = response.json.data[service]?.[country];
	if (!offer || typeof offer !== 'object') return { state: 'noStock', httpStatus: response.httpStatus };
	return { ...publicStatus(response), ...normalizeOffer(offer), operatorOffers: normalizeOperators(operatorResponse) };
}

export async function heroLeaderboard({ apiKey, demo }) {
	const rows = [];
	if (demo) {
		for (const service of demoServices) {
			if (isAnyOtherService(service.id, service.name)) continue;
			for (const country of demoCountries) {
				const quote = await heroQuote({ demo: true, service: service.id, country: country.id });
				if (quote.state === 'ok') rows.push({
					service: service.id, country: country.id,
					price: quote.minimumPrice ?? quote.defaultPrice,
					available: quote.available,
				});
			}
		}
	} else {
		const response = await rest('/activations/offers/sms', apiKey);
		if (response.state !== 'ok') return publicStatus(response);
		const data = response.json?.data;
		if (!data || typeof data !== 'object' || Array.isArray(data)) return { state: 'unknown', httpStatus: response.httpStatus };
		for (const [service, countries] of Object.entries(data)) {
			if (!isHeroService(service) || isAnyOtherService(service, service) || !countries || typeof countries !== 'object') continue;
			for (const [countryValue, rawOffer] of Object.entries(countries)) {
				const country = Number(countryValue);
				if (!isHeroCountry(country) || !rawOffer || typeof rawOffer !== 'object') continue;
				const offer = normalizeOffer(rawOffer);
				const price = offer.minimumPrice ?? offer.defaultPrice;
				if (price === null || offer.available === null || offer.available <= 0) continue;
				rows.push({ service, country, price, available: offer.available });
			}
		}
	}

	const byService = new Map();
	for (const row of rows) {
		const current = byService.get(row.service) || { service: row.service, country: row.country, price: row.price, available: 0 };
		current.available += row.available || 0;
		if (row.price < current.price) Object.assign(current, { country: row.country, price: row.price });
		byService.set(row.service, current);
	}
	const serviceRanking = [...byService.values()]
		.sort((a, b) => b.available - a.available || a.price - b.price).slice(0, 12);
	const lowPriceRanking = [...rows]
		.sort((a, b) => a.price - b.price || (b.available || 0) - (a.available || 0)).slice(0, 12);
	return { state: 'ok', serviceRanking, lowPriceRanking };
}

function normalizeOrders(data) {
	if (!Array.isArray(data)) return [];
	const orders = [];
	for (const item of data) {
		if (typeof item?.id === 'number' && !Number.isSafeInteger(item.id)) continue;
		const id = String(item?.id ?? '');
		const phone = String(item?.phone ?? '');
		if (!/^\d{1,24}$/.test(id) || !/^\+?\d{5,20}$/.test(phone)) continue;
		orders.push({
			id, phone: phone.startsWith('+') ? phone : `+${phone}`,
			price: displayPrice(item.price), service: isHeroService(item.service) ? item.service : '',
			operator: isHeroOperator(item.operator) ? item.operator : '',
			country: isHeroCountry(item.country) ? item.country : null,
			state: item.otpLast?.smsCode ? 'received' : 'waiting',
			code: typeof item.otpLast?.smsCode === 'string' ? item.otpLast.smsCode.slice(0, 128) : '',
			smsText: typeof item.otpLast?.smsText === 'string' ? item.otpLast.smsText.slice(0, 1000) : '',
			phoneFrom: typeof item.otpLast?.phoneFrom === 'string' || typeof item.otpLast?.phoneFrom === 'number'
				? String(item.otpLast.phoneFrom).slice(0, 64) : '',
			receivedAt: typeof item.otpLast?.receivedAt === 'string' ? item.otpLast.receivedAt : '',
			createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
			expiredAt: typeof item.expiredAt === 'string' ? item.expiredAt : '',
			otpTotalCount: count(item.otpTotalCount),
		});
	}
	return orders;
}

const demoActive = [{ id: '10002', phone: '+12025550102', service: 'tg', country: 2, price: 0.045, state: 'waiting' }];

export async function heroActive({ apiKey, demo }) {
	if (demo) return { state: 'ok', orders: demoActive };
	const response = await rest('/activations?verificationType=sms&size=25&page=1&sort%5Bid%5D=desc', apiKey);
	if (response.state !== 'ok') return publicStatus(response);
	if (!Array.isArray(response.json.data)) return { state: 'unknown', httpStatus: response.httpStatus };
	return { ...publicStatus(response), orders: normalizeOrders(response.json.data) };
}

function normalizeOtpResponse(response) {
	if (response.state !== 'ok') return publicStatus(response);
	const payload = response.json?.data;
	const otp = Array.isArray(payload) ? payload.at(-1) : payload?.otpLast || payload;
	if (!otp || typeof otp !== 'object') return { state: 'unknown', httpStatus: response.httpStatus };
	return {
		state: 'ok', httpStatus: response.httpStatus,
		code: typeof otp.smsCode === 'string' ? otp.smsCode.slice(0, 128) : '',
		smsText: typeof otp.smsText === 'string' ? otp.smsText.slice(0, 1000) : '',
		phoneFrom: typeof otp.phoneFrom === 'string' || typeof otp.phoneFrom === 'number' ? String(otp.phoneFrom).slice(0, 64) : '',
		receivedAt: typeof otp.receivedAt === 'string' ? otp.receivedAt : '',
	};
}

export async function heroStatuses(options, activationIds) {
	const { queryStatuses } = await import('./smsbower-service');
	const baseRows = await queryStatuses({ ...options, provider: 'hero' }, activationIds);
	if (options.demo) return baseRows;
	return Promise.all(baseRows.map(async (row) => {
		if (row.state !== 'received') return row;
		const response = normalizeOtpResponse(await rest(`/activations/${row.id}/otp/last`, options.apiKey));
		return response.state === 'ok'
			? { ...row, ...response, state: 'received' }
			: { ...row, receivedAt: '', smsText: '', phoneFrom: '' };
	}));
}

const rentDurations = new Set([24, 72, 168, 336, 720, 1440, 2160, 4320]);
export async function heroActivationOptions({ apiKey, demo }, activationId, action) {
	if (!['reactivate', 'prolong'].includes(action)) return { state: 'httpError' };
	if (demo) return { state: 'ok', options: [{ duration: { value: 24, unit: 'hour' }, price: 1.25 }, { duration: { value: 72, unit: 'hour' }, price: 3.1 }] };
	const response = await rest(`/activations/${activationId}/${action}/options`, apiKey);
	if (response.state !== 'ok') return publicStatus(response);
	const options = response.json?.data?.options;
	if (!Array.isArray(options)) return { state: 'unknown', httpStatus: response.httpStatus };
	return {
		state: 'ok',
		options: options.flatMap((item) => {
			const duration = Number(item?.duration?.value);
			const unit = item?.duration?.unit;
			const price = displayPrice(item?.price);
			return Number.isInteger(duration) && rentDurations.has(duration) && unit === 'hour' && price !== null
				? [{ duration: { value: duration, unit }, price }] : [];
		}),
	};
}

export async function heroActivationAction({ apiKey, demo }, activationId, action, duration) {
	if (!['cancel', 'finish', 'replace', 'reactivate', 'prolong'].includes(action)) return { state: 'httpError' };
	if (['reactivate', 'prolong'].includes(action) && !rentDurations.has(duration)) return { state: 'httpError' };
	if (demo) return { state: 'ok', activation: null };
	let response;
	if (action === 'cancel') response = await rest(`/activations/${activationId}`, apiKey, undefined, 'DELETE');
	else if (action === 'finish') response = await rest(`/activations/${activationId}/finish`, apiKey, undefined, 'POST');
	else if (action === 'replace') response = await rest(`/activations/${activationId}/replace`, apiKey, undefined, 'POST');
	else response = await rest(`/activations/${activationId}/${action}`, apiKey, { duration });
	if (response.state !== 'ok') return publicStatus(response);
	const data = response.json?.data;
	const activation = Array.isArray(data) ? normalizeOrders(data)[0] : data ? normalizeOrders([data])[0] : null;
	return { state: 'ok', activation };
}

export async function heroPurchase({ apiKey, demo, service, country, amount, maxPrice, fixedPrice, operator }) {
	if (demo) {
		const quote = await heroQuote({ demo, service, country });
		const offer = operator ? quote.operatorOffers?.find(({ id }) => id === operator) : quote;
		const tier = offer?.tiers?.find(({ price, available }) => available >= amount &&
			(fixedPrice ? price === Number(maxPrice) : price <= Number(maxPrice)));
		if (!tier) return { state: 'noStock' };
		const orders = Array.from({ length: amount }, (_, index) => ({
			id: '9' + BigInt('0x' + crypto.randomUUID().replaceAll('-', '').slice(0, 16)).toString().padStart(20, '0'), phone: `+120255501${String(4 + index).padStart(2, '0')}`,
			service, country, price: tier.price, operator: operator || '',
		}));
		return { state: 'ok', orders, amount };
	}
	const response = await rest('/activations', apiKey, {
		service, country, amount, maxPrice: Number(maxPrice), fixedPrice, verificationType: 'sms',
		...(operator ? { operator } : {}),
	});
	const { state, httpStatus } = response;
	if (state === 'timeout' || state === 'networkError' || state === 'unknown' || httpStatus >= 500 || (httpStatus >= 300 && httpStatus < 400)) {
		return { state: 'purchaseUncertain', httpStatus };
	}
	if (state !== 'ok') return publicStatus(response);
	const orders = normalizeOrders(response.json.data);
	if (orders.length === 0) return { state: 'purchaseUncertain', httpStatus };
	return { state: 'ok', httpStatus, orders, amount };
}

export async function reserveHeroPurchase(db, requestId) {
	await db.prepare(`CREATE TABLE IF NOT EXISTS sms_purchase_requests (
		request_id TEXT PRIMARY KEY NOT NULL,
		created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
	)`).run();
	const inserted = await db.prepare(`INSERT INTO sms_purchase_requests (request_id) VALUES (?)
		ON CONFLICT(request_id) DO NOTHING RETURNING request_id`).bind(requestId).first();
	return Boolean(inserted);
}

export async function reserveHeroActivationAction(db, requestId) {
	await db.prepare(`CREATE TABLE IF NOT EXISTS sms_activation_actions (
		request_id TEXT PRIMARY KEY NOT NULL,
		created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
	)`).run();
	const inserted = await db.prepare(`INSERT INTO sms_activation_actions (request_id) VALUES (?)
		ON CONFLICT(request_id) DO NOTHING RETURNING request_id`).bind(requestId).first();
	return Boolean(inserted);
}
