import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { loadTurnstileScript } from './turnstile-script.js'

const errors = {
  '110100': 'invalidKey',
  '110110': 'invalidKey',
  '110200': 'domain',
  '110600': 'timeout',
  '110620': 'timeout',
  '200100': 'clock',
  '200500': 'frame',
  '400020': 'invalidKey',
  '400070': 'invalidKey',
}

export function useTurnstile(container, getSettings) {
  const visible = ref(false)
  const loading = ref(false)
  const token = ref('')
  const error = ref(null)
  const canRetry = computed(() => error.value && !['missingKeys', 'invalidKey', 'domain'].includes(error.value.kind))
  let generation = 0
  let widget

  function removeWidget() {
    if (!widget) return
    const { api, id } = widget
    widget = undefined
    api.remove(id)
  }

  function clear() {
    generation++
    removeWidget()
    visible.value = false
    loading.value = false
    token.value = ''
    error.value = null
  }

  async function start() {
    if (loading.value) return

    const current = ++generation
    token.value = ''
    error.value = null
    visible.value = true
    removeWidget()

    const { siteKey, turnstileConfigured } = getSettings()
    if (typeof siteKey !== 'string' || !siteKey.trim() || turnstileConfigured === false) {
      error.value = { kind: 'missingKeys' }
      return
    }

    loading.value = true
    let scriptReady = false
    try {
      await nextTick()
      const node = container.value
      if (current !== generation || !node) return

      const api = await loadTurnstileScript()
      scriptReady = true
      if (current !== generation || container.value !== node) return

      function failed(kind, code) {
        if (current !== generation) return
        token.value = ''
        error.value = { kind, code }
      }

      const id = api.render(node, {
        sitekey: siteKey.trim(),
        size: 'flexible',
        retry: 'never',
        'refresh-expired': 'manual',
        'refresh-timeout': 'manual',
        callback: (value) => {
          if (current !== generation) return
          token.value = value
          error.value = null
        },
        'expired-callback': () => failed('expired'),
        'timeout-callback': () => failed('timeout'),
        'error-callback': (value) => {
          const code = /^\d{6}$/.test(String(value)) ? String(value) : ''
          failed(errors[code] ?? 'challenge', code)
          return true
        },
      })
      widget = { api, id }
    } catch {
      if (current === generation) error.value = { kind: scriptReady ? 'challenge' : 'script' }
    } finally {
      if (current === generation) loading.value = false
    }
  }

  function consumeToken() {
    const value = token.value
    token.value = ''
    return value
  }

  onBeforeUnmount(clear)
  return { visible, loading, token, error, canRetry, start, clear, consumeToken }
}
