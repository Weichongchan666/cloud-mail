import { bodyLimit } from 'hono/body-limit';
import app from '../hono/hono';
import result from '../model/result';
import userContext from '../security/user-context';
import {
	beginRecoveryVerification, recoverySettings, requestPasswordReset, resetRecoveredPassword,
	validRecoveryPassword, verifyRecoveryEmail,
} from '../service/password-recovery-service';

app.use('/password-recovery/*', async (c, next) => {
	c.header('Cache-Control', 'no-store');
	await next();
});
app.use('/password-recovery/*', bodyLimit({
	maxSize: 4096,
	onError: (c) => c.json(result.fail('Request body too large', 400)),
}));

const readBody = async (c) => (await c.req.json().catch(() => null)) ?? {};
const reply = (c, state) => c.json(result.ok({ state }));

app.get('/password-recovery/settings', async (c) =>
	c.json(result.ok(await recoverySettings(c, userContext.getUserId(c)))));

app.post('/password-recovery/backup', async (c) =>
	reply(c, await beginRecoveryVerification(c, userContext.getUserId(c), await readBody(c))));

app.post('/password-recovery/verify', async (c) => {
	const { token } = await readBody(c);
	return reply(c, await verifyRecoveryEmail(c, token) ? 'verified' : 'invalidLink');
});

app.post('/password-recovery/request', async (c) => {
	const { email } = await readBody(c);
	c.executionCtx.waitUntil(requestPasswordReset(c, email).catch(() => console.warn('Password recovery request could not be completed')));
	return reply(c, 'requestAccepted');
});

app.post('/password-recovery/reset', async (c) => {
	const { token, password, confirmation } = await readBody(c);
	if (!validRecoveryPassword(password, confirmation)) return reply(c, 'invalidPassword');
	return reply(c, await resetRecoveredPassword(c, token, password) ? 'passwordReset' : 'invalidLink');
});
