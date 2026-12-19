import { defineStore } from 'pinia'

export const useUiStore = defineStore('ui', {
    state: () => ({
        asideShow: window.innerWidth > 1024,
        accountShow: false,
        backgroundLoading: true,
        changeNotice: 0,
        writerRef: null,
        changePreview: 0,
        previewData: {},
        key: 0,
        dark: false,
        asideCount: {
            email: 0,
            send: 0,
            sysEmail: 0
        }
    }),
    actions: {
        setDark(dark) {
            document.documentElement.classList.toggle('dark', dark);
            const touchLayout = !window.matchMedia('(pointer: fine) and (hover: hover)').matches;
            const themeColor = dark ? (touchLayout ? '#141414' : '#000000') : (touchLayout ? '#FFFFFF' : '#F1F1F1');
            document.getElementById('theme-color-meta')?.setAttribute('content', themeColor);
            this.dark = dark;
        },
        showNotice() {
            this.changeNotice ++
        },
        previewNotice(data) {
            this.previewData = data
            this.changePreview ++
        }
    },
    persist: {
        pick: ['accountShow','dark'],
    },
})
