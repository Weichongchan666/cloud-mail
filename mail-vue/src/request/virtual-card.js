import http from '@/axios/index.js';

export function virtualCardOptions() {
    return http.get('/virtual-card/options');
}

export function generateVirtualCardProfile(country, area) {
    return http.post('/virtual-card/profile', { country, area });
}

export function simulateVirtualCardIssue(details) {
    return http.post('/virtual-card/issue', details);
}
