import { bodyLimit } from 'hono/body-limit';
import app from '../hono/hono';
import result from '../model/result';
import userContext from '../security/user-context';
import { t } from '../i18n/i18n';
import { checkBalance, queryStatuses } from '../service/smsbower-service';
import { heroActivationAction, heroActivationOptions, heroActive, heroCatalog, heroLeaderboard, heroPurchase, heroQuote, heroStatuses, isHeroCountry, isHeroOperator, isHeroPrice, isHeroService, reserveHeroActivationAction, reserveHeroPurchase } from '../service/hero-sms-service';
import { readSmsSettings, saveSmsSettings, sealSmsKey, settingsSummary, unsealSmsKey } from '../service/sms-connection-settings';
import {
	ensureSmsOrderOwnership, findSmsOrderOwner, listOwnedSmsOrders, ownsSmsOrders, recordSmsOrders,
	setSmsOrderState, smsOrderScope,
} from '../service/sms-order-ownership';

const isSmsAdmin = (c) => Boolean(c.env.admin && userContext.getUser(c)?.email === c.env.admin);

app.use('/sms/*', async (c, next) => {
	c.header('Cache-Control', 'no-store');
	const settingsPath = c.req.path === '/sms/settings' || c.req.path.startsWith('/sms/settings/');
	if (settingsPath && !isSmsAdmin(c)) {
		return c.json(result.fail(t('unauthorized'), 403));
	}
	await next();
});

app.use('/sms/*', bodyLimit({
	maxSize: 4096,
	onError: (c) => c.json(result.fail('Request body too large', 400)),
}));

async function readBody(c) {
	const body = await c.req.json().catch(() => null);
	return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
}

function validSettings(body) {
	return body && ['hero', 'smsbower'].includes(body.provider) && typeof body.demo === 'boolean' &&
		typeof body.apiKey === 'string' && /^[!-~]{0,256}$/.test(body.apiKey);
}

const reply = (c, data) => c.json(result.ok(data));
const failed = (c, message) => c.json(result.fail(message, 400));
const validActivationId = (id) => typeof id === 'string' && /^[0-9]{1,24}$/.test(id);

app.get('/sms/settings', async (c) => reply(c, settingsSummary(await readSmsSettings(c.env.db))));

app.post('/sms/settings/test', async (c) => {
	const body = await readBody(c);
	if (!validSettings(body)) return failed(c, 'Invalid connection settings');
	const { provider, demo } = body;
	let apiKey = demo ? '' : body.apiKey;
	if (!demo && !apiKey) {
		const saved = await readSmsSettings(c.env.db);
		if (saved.provider === provider) {
			try {
				apiKey = await unsealSmsKey(c.env, saved);
			} catch {
				return reply(c, { state: 'keyUnreadable' });
			}
		}
		if (!apiKey) return reply(c, { state: 'keyRequired' });
	}
	return reply(c, await checkBalance({ provider, demo, apiKey }));
});

app.put('/sms/settings', async (c) => {
	const body = await readBody(c);
	if (!validSettings(body) || typeof body.revision !== 'string') return failed(c, 'Invalid connection settings');
	const saved = await readSmsSettings(c.env.db);
	if (body.revision !== saved.revision) return reply(c, { state: 'settingsChanged' });

	const { provider, demo } = body;
	let sealedKey = saved.provider === provider ? saved.sealedKey : '';
	if (!demo) {
		if (!body.apiKey && !sealedKey) return reply(c, { state: 'keyRequired' });
		try {
			if (body.apiKey) sealedKey = await sealSmsKey(c.env, provider, body.apiKey);
			else await unsealSmsKey(c.env, saved);
		} catch {
			return reply(c, { state: body.apiKey ? 'saveFailed' : 'keyUnreadable' });
		}
	}
	const updated = { provider, demo, sealedKey, revision: crypto.randomUUID() };
	if (!await saveSmsSettings(c.env.db, updated, saved.revision)) return reply(c, { state: 'settingsChanged' });
	return reply(c, { state: 'saved', settings: settingsSummary(updated) });
});

app.get('/sms/overview', async (c) => {
	const { demo, revision, provider } = await readSmsSettings(c.env.db);
	return reply(c, { demo, revision, canOrder: provider === 'hero', canManageAllOrders: isSmsAdmin(c) });
});

async function connectionFor(c, revision, needsCatalog = false) {
	const settings = await readSmsSettings(c.env.db);
	if (revision !== settings.revision) return { state: 'settingsChanged' };
	if (needsCatalog && settings.provider !== 'hero') return { state: 'catalogUnavailable' };
	if (settings.demo) return { state: 'ok', options: { provider: settings.provider, demo: true, apiKey: '' } };
	try {
		const apiKey = await unsealSmsKey(c.env, settings);
		if (apiKey) return { state: 'ok', options: { provider: settings.provider, demo: false, apiKey } };
	} catch {
		// Only connection settings surface credential errors.
	}
	return { state: 'connectionUnavailable' };
}

async function orderContext(c, options) {
	const db = c.env.db;
	const scope = await smsOrderScope(c.env, options);
	await ensureSmsOrderOwnership(db);
	return { db, scope, userId: userContext.getUserId(c) };
}

function orderFacingResult({ httpStatus, providerCode, ...response }) {
	if (['rejected', 'badAction'].includes(response.state)) response.state = 'connectionUnavailable';
	return response;
}

app.post('/sms/status', async (c) => {
	const body = await readBody(c);
	const ids = body?.activationIds;
	if (!Array.isArray(ids) || ids.length < 1 || ids.length > 10 ||
		ids.some((id) => typeof id !== 'string' || !/^[0-9]{1,24}$/.test(id))) {
		return failed(c, 'Expected 1–10 numeric activation IDs');
	}
	const connection = await connectionFor(c, body.revision);
	if (connection.state !== 'ok') return reply(c, { state: connection.state });
	const uniqueIds = [...new Set(ids)];
	if (!isSmsAdmin(c)) {
		const { db, scope, userId } = await orderContext(c, connection.options);
		if (!await ownsSmsOrders(db, scope, userId, uniqueIds)) return reply(c, { state: 'orderUnavailable' });
	}
	const rows = connection.options.provider === 'hero'
		? await heroStatuses(connection.options, uniqueIds)
		: await queryStatuses(connection.options, uniqueIds);
	return reply(c, { state: 'ok', rows: rows.map(orderFacingResult) });
});

app.post('/sms/catalog', async (c) => {
	const body = await readBody(c);
	if (!body) return failed(c, 'Invalid request');
	const connection = await connectionFor(c, body.revision, true);
	if (connection.state !== 'ok') return reply(c, { state: connection.state });
	return reply(c, orderFacingResult(await heroCatalog(connection.options.demo)));
});

app.post('/sms/leaderboard', async (c) => {
	const body = await readBody(c);
	if (!body) return failed(c, 'Invalid request');
	const connection = await connectionFor(c, body.revision, true);
	if (connection.state !== 'ok') return reply(c, { state: connection.state });
	return reply(c, orderFacingResult(await heroLeaderboard(connection.options)));
});

app.post('/sms/quote', async (c) => {
	const body = await readBody(c);
	if (!body || !isHeroService(body.service) || !isHeroCountry(body.country)) {
		return failed(c, 'Expected a service and country');
	}
	const connection = await connectionFor(c, body.revision, true);
	if (connection.state !== 'ok') return reply(c, { state: connection.state });
	const quote = await heroQuote({ ...connection.options, service: body.service, country: body.country });
	return reply(c, orderFacingResult(quote));
});

app.post('/sms/active', async (c) => {
	const body = await readBody(c);
	if (!body) return failed(c, 'Invalid request');
	const connection = await connectionFor(c, body.revision, true);
	if (connection.state !== 'ok') return reply(c, { state: connection.state });
	if (isSmsAdmin(c)) return reply(c, orderFacingResult(await heroActive(connection.options)));
	const { db, scope, userId } = await orderContext(c, connection.options);
	return reply(c, { state: 'ok', orders: await listOwnedSmsOrders(db, scope, userId) });
});

app.post('/sms/activation/options', async (c) => {
	const body = await readBody(c);
	if (!validActivationId(body?.activationId) || !['reactivate', 'prolong'].includes(body?.action)) {
		return failed(c, 'Invalid activation option request');
	}
	const connection = await connectionFor(c, body.revision, true);
	if (connection.state !== 'ok') return reply(c, { state: connection.state });
	if (!isSmsAdmin(c)) {
		const { db, scope, userId } = await orderContext(c, connection.options);
		if (await findSmsOrderOwner(db, scope, body.activationId) !== userId) return reply(c, { state: 'orderUnavailable' });
	}
	return reply(c, orderFacingResult(await heroActivationOptions(connection.options, body.activationId, body.action)));
});

app.post('/sms/activation/action', async (c) => {
	const body = await readBody(c);
	const action = body?.action;
	if (!validActivationId(body?.activationId) || !['cancel', 'finish', 'replace', 'reactivate', 'prolong'].includes(action) ||
		typeof body.requestId !== 'string' || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(body.requestId) ||
		(['reactivate', 'prolong'].includes(action) && !Number.isInteger(body.duration))) {
		return failed(c, 'Invalid activation action');
	}
	const connection = await connectionFor(c, body.revision, true);
	if (connection.state !== 'ok') return reply(c, { state: connection.state });
	const { db, scope, userId } = await orderContext(c, connection.options);
	const owner = await findSmsOrderOwner(db, scope, body.activationId);
	if (!isSmsAdmin(c) && owner !== userId) return reply(c, { state: 'orderUnavailable' });
	if (!connection.options.demo && !await reserveHeroActivationAction(c.env.db, body.requestId)) {
		return reply(c, { state: 'duplicateAction' });
	}
	const outcome = await heroActivationAction(connection.options, body.activationId, action, body.duration);
	if (outcome.state === 'ok' && owner !== undefined) {
		try {
			if (outcome.activation && !await recordSmsOrders(db, scope, owner, [outcome.activation])) {
				return reply(c, { state: 'ownershipUncertain' });
			}
			if (action === 'cancel' || action === 'finish') {
				const state = action === 'cancel' ? 'cancelled' : 'finished';
				await setSmsOrderState(db, scope, body.activationId, owner, state);
			}
		} catch {
			return reply(c, { state: 'ownershipUncertain' });
		}
	}
	return reply(c, orderFacingResult(outcome));
});

app.post('/sms/purchase', async (c) => {
	const body = await readBody(c);
	if (!body || !isHeroService(body.service) || !isHeroCountry(body.country) ||
		!Number.isInteger(body.amount) || body.amount < 1 || body.amount > 10 ||
		(body.operator !== undefined && body.operator !== '' && !isHeroOperator(body.operator)) ||
		!isHeroPrice(body.maxPrice) || typeof body.fixedPrice !== 'boolean' || body.confirmed !== true ||
		typeof body.requestId !== 'string' || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(body.requestId)) {
		return failed(c, 'Invalid purchase parameters');
	}
	const connection = await connectionFor(c, body.revision, true);
	if (connection.state !== 'ok') return reply(c, { state: connection.state });
	const { db, scope, userId } = await orderContext(c, connection.options);
	// Atomically reserve the confirmed request before sending a potentially billable call.
	if (!connection.options.demo && !await reserveHeroPurchase(c.env.db, body.requestId)) {
		return reply(c, { state: 'duplicatePurchase' });
	}
	const outcome = await heroPurchase({ ...body, ...connection.options });
	if (outcome.state === 'ok') {
		try {
			if (!await recordSmsOrders(db, scope, userId, outcome.orders)) {
				return reply(c, { state: 'ownershipUncertain' });
			}
		} catch {
			return reply(c, { state: 'ownershipUncertain' });
		}
	}
	return reply(c, orderFacingResult(outcome));
});
