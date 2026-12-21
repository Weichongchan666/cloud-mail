import http from '@/axios/index.js';

const options = { noMsg: true, timeout: 20000 };

export function getRecoverySettings() {
    return http.get('/password-recovery/settings', options);
}

export function beginRecoveryVerification(email, password) {
    return http.post('/password-recovery/backup', { email, password }, options);
}

export function verifyRecoveryEmail(token) {
    return http.post('/password-recovery/verify', { token }, options);
}

export function requestPasswordReset(email) {
    return http.post('/password-recovery/request', { email }, options);
}

export function confirmPasswordReset(token, password, confirmation) {
    return http.post('/password-recovery/reset', { token, password, confirmation }, options);
}
