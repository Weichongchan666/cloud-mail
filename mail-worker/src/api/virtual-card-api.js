import { bodyLimit } from 'hono/body-limit';
import app from '../hono/hono';
import result from '../model/result';
import { createDemoCardProfile, demoCardOptions, issueDemoCard } from '../service/virtual-card-demo';

app.use('/virtual-card/*', async (c, next) => {
	c.header('Cache-Control', 'no-store');
	await next();
});

app.use('/virtual-card/*', bodyLimit({
	maxSize: 4096,
	onError: (c) => c.json(result.fail('Request body too large', 400)),
}));

app.get('/virtual-card/options', (c) => c.json(result.ok(demoCardOptions)));

app.post('/virtual-card/profile', async (c) => {
	const body = await c.req.json().catch(() => null);
	const profile = createDemoCardProfile(body?.country, {
		area: body?.area,
		noStateSalesTaxOnly: body?.noStateSalesTaxOnly,
	});
	return c.json(profile ? result.ok(profile) : result.fail('Invalid demo address filters', 400));
});

app.post('/virtual-card/issue', async (c) => {
	const body = await c.req.json().catch(() => null);
	const card = issueDemoCard(body);
	return c.json(card ? result.ok(card) : result.fail('Invalid demo transaction', 400));
});
