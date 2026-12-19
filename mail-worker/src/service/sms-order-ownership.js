const encoder = new TextEncoder();

export async function smsOrderScope(env, { provider, demo, apiKey }) {
	if (demo) return provider + ':demo';
	const key = await crypto.subtle.importKey(
		'raw', encoder.encode(env.SMS_SETTINGS_SECRET || env.jwt_secret), { name: 'HMAC', hash: 'SHA-256' },
		false, ['sign']
	);
	const digest = await crypto.subtle.sign('HMAC', key, encoder.encode(JSON.stringify(['sms-order-scope-v1', provider, apiKey])));
	return btoa(String.fromCharCode(...new Uint8Array(digest)));
}

export async function ensureSmsOrderOwnership(db) {
	await db.batch([
		db.prepare(`CREATE TABLE IF NOT EXISTS sms_order_ownership (
			connection_scope TEXT NOT NULL,
			activation_id TEXT NOT NULL,
			user_id INTEGER NOT NULL,
			order_json TEXT NOT NULL,
			created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
			PRIMARY KEY (connection_scope, activation_id)
		)`),
		db.prepare(`CREATE INDEX IF NOT EXISTS sms_order_ownership_user_idx
			ON sms_order_ownership (connection_scope, user_id, created_at DESC)`),
	]);
}

export async function findSmsOrderOwner(db, scope, id) {
	const row = await db.prepare(`SELECT user_id FROM sms_order_ownership
		WHERE connection_scope = ? AND activation_id = ?`).bind(scope, id).first();
	return row?.user_id;
}

export async function ownsSmsOrders(db, scope, userId, ids) {
	const placeholders = ids.map(() => '?').join(', ');
	const row = await db.prepare(`SELECT COUNT(*) AS count FROM sms_order_ownership
		WHERE connection_scope = ? AND user_id = ? AND activation_id IN (${placeholders})`)
		.bind(scope, userId, ...ids).first();
	return row?.count === ids.length;
}

export async function listOwnedSmsOrders(db, scope, userId) {
	const { results } = await db.prepare(`SELECT order_json FROM sms_order_ownership
		WHERE connection_scope = ? AND user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 25`)
		.bind(scope, userId).all();
	return results.map(({ order_json }) => JSON.parse(order_json));
}

export async function recordSmsOrders(db, scope, userId, orders) {
	const insert = db.prepare(`INSERT INTO sms_order_ownership (connection_scope, activation_id, user_id, order_json)
		VALUES (?, ?, ?, ?)
		ON CONFLICT (connection_scope, activation_id) DO UPDATE SET order_json = excluded.order_json
		WHERE sms_order_ownership.user_id = excluded.user_id RETURNING activation_id`);
	const results = await db.batch(orders.map(({ id, phone, service, country, price, operator, state }) =>
		insert.bind(scope, id, userId, JSON.stringify({ id, phone, service, country, price, operator, state }))
	));
	return results.every(result => result.results?.length === 1);
}

export async function setSmsOrderState(db, scope, id, owner, state) {
	await db.prepare(
		"UPDATE sms_order_ownership SET order_json = json_set(order_json, '$.state', ?) " +
		"WHERE connection_scope = ? AND activation_id = ? AND user_id = ?"
	).bind(state, scope, id, owner).run();
}
