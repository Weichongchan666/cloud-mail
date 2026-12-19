const endpoints = {
	smsbower: 'https://smsbower.page/stubs/handler_api.php',
	hero: 'https://hero-sms.com/stubs/handler_api.php',
};
const demoStatuses = new Map([
	['10001', 'STATUS_OK:004829'],
	['10002', 'STATUS_WAIT_CODE'],
	['10003', 'STATUS_CANCEL'],
]);
const smsStates = new Map([
	['STATUS_WAIT_CODE', 'waiting'],
	['STATUS_WAIT_RETRY', 'waitingRetry'],
	['STATUS_CANCEL', 'cancelled'],
	['STATUS_OK', 'received'],
]);

function decodeResponse(action, httpStatus, body, apiKey) {
	// Only expose known fields. Provider error bodies can contain confidential data.
	const separator = body.indexOf(':');
	const token = (separator < 0 ? body : body.slice(0, separator)).trim();
	const value = separator < 0 ? '' : body.slice(separator + 1).trim();
	const response = (state, providerCode, data = {}) => ({ state, providerCode, httpStatus, ...data });

	if (httpStatus === 429) return response('rateLimited', 'HTTP_429');
	if (httpStatus === 401 || (httpStatus < 500 && token === 'BAD_KEY')) {
		return response('rejected', token === 'BAD_KEY' ? token : 'HTTP_401');
	}
	if (httpStatus < 500 && token === 'NO_ACTIVATION' && action === 'getStatus') return response('missing', token);
	if (httpStatus < 500 && token === 'BAD_ACTION') return response('badAction', token);
	if (httpStatus < 200 || httpStatus >= 300) return response('httpError', `HTTP_${httpStatus}`);

	if (action === 'getBalance' && token === 'ACCESS_BALANCE' && /^-?\d{1,20}(\.\d{1,16})?$/.test(value) && value !== apiKey) {
		return response('connected', token, { balance: value });
	}
	if (action === 'getStatus' && smsStates.has(token)) {
		const state = smsStates.get(token);
		const code = value.length <= 128 && value !== apiKey ? value : '';
		if (state === 'received' && !code) return response('unknown', 'UNKNOWN_RESPONSE');
		return response(state, token, state === 'received' || state === 'waitingRetry' ? { code } : {});
	}
	return response('unknown', 'UNKNOWN_RESPONSE');
}

async function callProvider(action, { apiKey, demo, provider = 'smsbower' }, activationId) {
	if (demo) {
		const demoHeroOrder = provider === 'hero' && (/^9\d{20}$/.test(activationId) || (Number(activationId) >= 10004 && Number(activationId) <= 10013));
		const body = action === 'getBalance' ? 'ACCESS_BALANCE:10.00'
			: demoStatuses.get(activationId) || (demoHeroOrder ? 'STATUS_WAIT_CODE' : 'NO_ACTIVATION');
		return decodeResponse(action, 200, body, '');
	}

	const url = new URL(endpoints[provider]);
	url.searchParams.set('api_key', apiKey);
	url.searchParams.set('action', action);
	if (activationId !== undefined) url.searchParams.set('id', activationId);
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 8000);
	try {
		const response = await fetch(url, { redirect: 'manual', signal: controller.signal });
		const body = response.status >= 500 ? '' : await response.text();
		return decodeResponse(action, response.status, body, apiKey);
	} catch {
		// The fetch error can include the URL and its API key.
		return { state: controller.signal.aborted ? 'timeout' : 'networkError', httpStatus: null, providerCode: '' };
	} finally {
		clearTimeout(timer);
	}
}

export function checkBalance(options) {
	return callProvider('getBalance', options);
}

export async function queryStatuses(options, activationIds) {
	const results = [];
	for (let start = 0; start < activationIds.length; start += 4) {
		const batch = await Promise.all(activationIds.slice(start, start + 4).map(async (id) => ({
			id,
			...await callProvider('getStatus', options, id),
		})));
		results.push(...batch);
		if (batch.some(({ state }) => state === 'rejected' || state === 'rateLimited')) {
			results.push(...activationIds.slice(results.length).map((id) => ({
				id, state: 'notQueried', httpStatus: null, providerCode: '',
			})));
			break;
		}
	}
	return results;
}
