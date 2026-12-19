import http from '@/axios/index.js';

export function smsOverview() {
    return http.get('/sms/overview');
}

export function smsSettings() {
    return http.get('/sms/settings');
}

export function saveSmsSettings(payload) {
    return http.put('/sms/settings', payload, { timeout: 10000 });
}

export function testSmsSettings(payload) {
    return http.post('/sms/settings/test', payload, { timeout: 10000 });
}

export function smsStatuses(payload) {
    return http.post('/sms/status', payload, { timeout: 28000 });
}

export function smsCatalog(revision) {
    return http.post('/sms/catalog', { revision }, { timeout: 12000 });
}

export function smsLeaderboard(revision) {
    return http.post('/sms/leaderboard', { revision }, { timeout: 18000 });
}

export function smsQuote(payload) {
    return http.post('/sms/quote', payload, { timeout: 12000 });
}

export function smsActive(revision) {
    return http.post('/sms/active', { revision }, { timeout: 12000 });
}

export function smsActivationOptions(payload) {
    return http.post('/sms/activation/options', payload, { timeout: 12000 });
}

export function smsActivationAction(payload) {
    return http.post('/sms/activation/action', payload, { timeout: 20000 });
}

export function smsPurchase(payload) {
    return http.post('/sms/purchase', payload, { timeout: 15000 });
}
