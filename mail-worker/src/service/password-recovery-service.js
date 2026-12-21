import cryptoUtils from '../utils/crypto-utils';
import KvConst from '../const/kv-const';
import emailService from './email-service';
import settingService from './setting-service';
import userService from './user-service';

const minute = 60000;
const lifetime = 15 * minute;
const tokenPattern = /^[a-f0-9]{64}$/;
const emailPattern = /^[a-z0-9.!#$%&'*+/=?^_\x60{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/i;
const encoder = new TextEncoder();
const hex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
const digest = async (value) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))));
const freshToken = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const activeUser = (user) => user && user.status === 0 && user.isDel === 0;

function emailAddress(value) {
	if (typeof value !== 'string') return '';
	const address = value.trim().toLowerCase();
	return address.length <= 254 && emailPattern.test(address) ? address : '';
}

function siteOrigin(c) {
	const server = new URL(c.req.url);
	const origin = c.req.header('Origin') || server.origin;
	if (origin === server.origin && server.protocol === 'https:') return origin;
	try {
		const local = new URL(origin);
		const loopback = (url) => ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
		if (local.origin === origin && loopback(server) && loopback(local) && local.protocol === 'http:') return origin;
	} catch {
		return '';
	}
	return '';
}

async function ensureTables(db) {
	const tables = await db.prepare(
		"SELECT COUNT(*) AS count FROM sqlite_schema WHERE type = 'table' AND name IN ('password_recovery', 'password_recovery_rate')"
	).first();
	if (tables?.count === 2) return;

	await db.batch([
		db.prepare("CREATE TABLE IF NOT EXISTS password_recovery (" +
			"user_id INTEGER PRIMARY KEY, email TEXT, origin TEXT, " +
			"pending_email TEXT, pending_origin TEXT, verify_hash TEXT UNIQUE, verify_salt TEXT, verify_expires INTEGER, " +
			"reset_hash TEXT UNIQUE, reset_salt TEXT, reset_expires INTEGER)"),
		db.prepare("CREATE TABLE IF NOT EXISTS password_recovery_rate (" +
			"bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL)"),
	]);
}

async function allow(db, key, limit, interval, now = Date.now()) {
	const bucket = await digest(key);
	const row = await db.prepare(
		"INSERT INTO password_recovery_rate (bucket, hits, expires) VALUES (?, 1, ?) " +
		"ON CONFLICT(bucket) DO UPDATE SET " +
		"hits = CASE WHEN expires <= ? THEN 1 ELSE hits + 1 END, " +
		"expires = CASE WHEN expires <= ? THEN excluded.expires ELSE expires END " +
		"WHERE expires <= ? OR hits < ? RETURNING hits"
	).bind(bucket, now + interval, now, now, now, limit).first();
	return Boolean(row);
}

async function sendMail(c, accountEmail, recipient, subject, text) {
	const settings = await settingService.query(c);
	const domain = accountEmail.split('@').at(-1);
	const resendToken = settings.resendTokens[domain];
	const params = {
		accountEmail: 'no-reply@' + domain,
		name: 'Cloud Mail',
		receiveEmail: [recipient],
		ccEmail: [],
		bccEmail: [],
		subject, text, attachments: [],
	};
	if (c.env.email) {
		try {
			await emailService.sendByCloudflareEmail(c, params);
			return;
		} catch {
			if (!resendToken) throw new Error('Recovery mail delivery failed');
		}
	}
	if (!resendToken) throw new Error('Recovery mail delivery is unavailable');
	const sent = await emailService.sendByResend(resendToken, params);
	if (sent.error || !sent.data?.id) throw new Error('Recovery mail delivery failed');
}

function sendLink(c, account, recipient, origin, kind, token) {
	const url = new URL('/password-recovery', origin);
	url.hash = new URLSearchParams({ action: kind, token }).toString();
	const verification = kind === 'verify';
	const subject = verification ? 'Cloud Mail — 验证备用邮箱 / Verify recovery email'
		: 'Cloud Mail — 重置密码 / Reset your password';
	const action = verification ? '确认备用邮箱 / Confirm your recovery email' : '重置密码 / Reset your password';
	return sendMail(c, account, recipient, subject,
		action + '\n\n' + url.href + '\n\n链接 15 分钟内有效，仅可使用一次。若非本人操作，请忽略。\n' +
		'This link expires in 15 minutes and can be used once. Ignore this message if you did not request it.');
}

function clientIp(c) {
	return c.req.header('CF-Connecting-IP') || 'local';
}

export async function recoverySettings(c, userId) {
	await ensureTables(c.env.db);
	const row = await c.env.db.prepare(
		'SELECT email, CASE WHEN verify_expires > ? THEN pending_email END AS pendingEmail FROM password_recovery WHERE user_id = ?'
	).bind(Date.now(), userId).first();
	return { email: row?.email ?? '', pendingEmail: row?.pendingEmail ?? '' };
}

export async function beginRecoveryVerification(c, userId, { email, password } = {}) {
	const backup = emailAddress(email);
	const origin = siteOrigin(c);
	if (!backup || !origin || typeof password !== 'string' || !password || password.length > 256) return 'invalid';
	const db = c.env.db;
	await ensureTables(db);
	if (!await allow(db, 'bind:' + userId, 5, 15 * minute)) return 'rateLimited';
	const account = await userService.selectById(c, userId);
	if (!activeUser(account) || !await cryptoUtils.verifyPassword(password, account.salt, account.password)) return 'wrongPassword';
	const settings = await settingService.query(c);
	const backupDomain = '@' + backup.split('@').at(-1);
	if (settings.domainList.some(domain => domain.toLowerCase() === backupDomain) || backup === account.email.toLowerCase()) {
		return 'externalRequired';
	}
	const token = freshToken();
	const hash = await digest(token);
	const pending = await db.prepare(
		"INSERT INTO password_recovery (user_id, pending_email, pending_origin, verify_hash, verify_salt, verify_expires) " +
		"SELECT user_id, ?, ?, ?, salt, ? FROM user WHERE user_id = ? AND salt = ? AND status = 0 AND is_del = 0 " +
		"ON CONFLICT(user_id) DO UPDATE SET pending_email = excluded.pending_email, pending_origin = excluded.pending_origin, " +
		"verify_hash = excluded.verify_hash, verify_salt = excluded.verify_salt, verify_expires = excluded.verify_expires " +
		"RETURNING user_id"
	).bind(backup, origin, hash, Date.now() + lifetime, userId, account.salt).first();
	if (!pending) return 'wrongPassword';
	try {
		await sendLink(c, account.email, backup, origin, 'verify', token);
		return 'verificationSent';
	} catch {
		await db.prepare(
			'UPDATE password_recovery SET pending_email = NULL, pending_origin = NULL, verify_hash = NULL, verify_salt = NULL, verify_expires = NULL ' +
			'WHERE user_id = ? AND verify_hash = ?'
		).bind(userId, hash).run();
		return 'deliveryFailed';
	}
}

export async function verifyRecoveryEmail(c, token) {
	if (typeof token !== 'string' || !tokenPattern.test(token)) return false;
	const db = c.env.db;
	await ensureTables(db);
	if (!await allow(db, 'verify-ip:' + clientIp(c), 20, 15 * minute)) return false;
	const row = await db.prepare(
		"UPDATE password_recovery " +
		"SET email = pending_email, origin = pending_origin, pending_email = NULL, pending_origin = NULL, " +
		"verify_hash = NULL, verify_salt = NULL, verify_expires = NULL, reset_hash = NULL, reset_salt = NULL, reset_expires = NULL " +
		"WHERE verify_hash = ? AND verify_expires > ? " +
		"AND EXISTS (SELECT 1 FROM user WHERE user_id = password_recovery.user_id AND salt = verify_salt AND status = 0 AND is_del = 0) " +
		"RETURNING user_id"
	).bind(await digest(token), Date.now()).first();
	return Boolean(row);
}

export async function requestPasswordReset(c, email) {
	const accountEmail = emailAddress(email);
	if (!accountEmail) return;
	const db = c.env.db;
	await ensureTables(db);
	if (!await allow(db, 'request-ip:' + clientIp(c), 12, 15 * minute)) return;
	if (!await allow(db, 'request-account:' + accountEmail, 3, 15 * minute)) return;

	const account = await userService.selectByEmail(c, accountEmail);
	if (!activeUser(account)) return;
	const token = freshToken();
	const hash = await digest(token);
	const now = Date.now();
	const issued = await db.prepare(
		"UPDATE password_recovery SET reset_hash = ?, reset_salt = ?, reset_expires = ? " +
		"WHERE user_id = ? AND email IS NOT NULL AND origin IS NOT NULL " +
		"AND (reset_hash IS NULL OR reset_expires <= ? OR reset_salt <> ?) " +
		"AND EXISTS (SELECT 1 FROM user WHERE user_id = password_recovery.user_id AND salt = ? AND status = 0 AND is_del = 0) " +
		"RETURNING email, origin"
	).bind(hash, account.salt, now + lifetime, account.userId, now, account.salt, account.salt).first();
	if (!issued) return;
	try {
		await sendLink(c, account.email, issued.email, issued.origin, 'reset', token);
	} catch {
		await db.prepare(
			'UPDATE password_recovery SET reset_hash = NULL, reset_salt = NULL, reset_expires = NULL WHERE user_id = ? AND reset_hash = ?'
		).bind(account.userId, hash).run();
		throw new Error('Recovery mail delivery failed');
	}
}

export function validRecoveryPassword(password, confirmation) {
	return typeof password === 'string' && password.length >= 6 && password.length <= 30 && password === confirmation;
}

export async function resetRecoveredPassword(c, token, password) {
	if (typeof token !== 'string' || !tokenPattern.test(token)) return false;
	const db = c.env.db;
	await ensureTables(db);
	if (!await allow(db, 'reset-ip:' + clientIp(c), 20, 15 * minute)) return false;
	const tokenHash = await digest(token);
	const { hash, salt } = await cryptoUtils.hashPassword(password);
	const [changed] = await db.batch([
		db.prepare(
			"UPDATE user SET password = ?, salt = ? WHERE status = 0 AND is_del = 0 AND EXISTS (" +
			"SELECT 1 FROM password_recovery WHERE user_id = user.user_id AND reset_salt = user.salt " +
			"AND reset_hash = ? AND reset_expires > ?) RETURNING user_id, email"
		).bind(hash, salt, tokenHash, Date.now()),
		db.prepare(
			"UPDATE password_recovery SET reset_hash = NULL, reset_salt = NULL, reset_expires = NULL, " +
			"verify_hash = NULL, verify_salt = NULL, verify_expires = NULL, pending_email = NULL, pending_origin = NULL " +
			"WHERE reset_hash = ? AND EXISTS (SELECT 1 FROM user WHERE user_id = password_recovery.user_id AND salt = ?)"
		).bind(tokenHash, salt),
	]);
	const account = changed.results?.[0];
	if (!account) return false;
	await c.env.kv.delete(KvConst.AUTH_INFO + account.user_id);
	c.executionCtx.waitUntil(notifyReset(c, account).catch(() => console.warn('Password recovery notification could not be delivered')));
	return true;
}

async function notifyReset(c, account) {
	const row = await c.env.db.prepare('SELECT email FROM password_recovery WHERE user_id = ?').bind(account.user_id).first();
	if (row?.email) {
		await sendMail(c, account.email, row.email, 'Cloud Mail — 密码已重置 / Password reset completed',
			'你的 Cloud Mail 密码已重置。若非本人操作，请联系站点管理员。\n\n' +
			'Your Cloud Mail password was reset. Contact your site administrator if you did not make this change.');
	}
}

export async function prunePasswordRecovery({ env }) {
	const table = await env.db.prepare(
		"SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'password_recovery_rate'"
	).first();
	if (table) await env.db.prepare('DELETE FROM password_recovery_rate WHERE expires <= ?').bind(Date.now()).run();
}
