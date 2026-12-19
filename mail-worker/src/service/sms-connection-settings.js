const initialSettings = { provider: 'hero', demo: true, revision: 'initial', sealedKey: '' };
const encoder = new TextEncoder();

async function encryptionKey(env) {
	const secret = env.SMS_SETTINGS_SECRET || env.jwt_secret;
	if (typeof secret !== 'string' || !secret) throw new Error('SMS settings encryption is unavailable');
	const key = await crypto.subtle.importKey('raw', encoder.encode(secret), 'HKDF', false, ['deriveKey']);
	return crypto.subtle.deriveKey({
		name: 'HKDF', hash: 'SHA-256', salt: encoder.encode('cloud-mail'), info: encoder.encode('sms-connection-v1'),
	}, key, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (text) => Uint8Array.from(atob(text), (character) => character.charCodeAt(0));

export async function sealSmsKey(env, provider, apiKey) {
	const iv = crypto.getRandomValues(new Uint8Array(12));
	const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode(provider) },
		await encryptionKey(env), encoder.encode(apiKey));
	return `${toBase64(iv)}.${toBase64(new Uint8Array(cipher))}`;
}

export async function unsealSmsKey(env, settings) {
	if (!settings.sealedKey) return '';
	const [iv, cipher] = settings.sealedKey.split('.');
	const key = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(iv), additionalData: encoder.encode(settings.provider) },
		await encryptionKey(env), fromBase64(cipher));
	return new TextDecoder().decode(key);
}

export async function readSmsSettings(db) {
	try {
		const row = await db.prepare('SELECT provider, demo, revision, sealed_key FROM sms_connection_settings WHERE id = 1').first();
		return row ? { provider: row.provider, demo: Boolean(row.demo), revision: row.revision, sealedKey: row.sealed_key } : initialSettings;
	} catch (error) {
		if (error.message?.includes('no such table: sms_connection_settings')) return initialSettings;
		throw error;
	}
}

export function settingsSummary({ provider, demo, revision, sealedKey }) {
	return { provider, demo, revision, hasKey: Boolean(sealedKey) };
}

export async function saveSmsSettings(db, settings, previousRevision) {
	await db.prepare(`CREATE TABLE IF NOT EXISTS sms_connection_settings (
		id INTEGER PRIMARY KEY CHECK (id = 1),
		provider TEXT NOT NULL,
		demo INTEGER NOT NULL,
		revision TEXT NOT NULL,
		sealed_key TEXT NOT NULL
	)`).run();
	const saved = await db.prepare(`INSERT INTO sms_connection_settings (id, provider, demo, revision, sealed_key)
		VALUES (1, ?, ?, ?, ?)
		ON CONFLICT(id) DO UPDATE SET provider = excluded.provider, demo = excluded.demo,
			revision = excluded.revision, sealed_key = excluded.sealed_key
		WHERE sms_connection_settings.revision = ?
		RETURNING id`).bind(settings.provider, Number(settings.demo), settings.revision, settings.sealedKey, previousRevision).first();
	return Boolean(saved);
}
