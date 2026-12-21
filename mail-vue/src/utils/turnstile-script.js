const scriptUrl = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let pending

export function loadTurnstileScript() {
  if (pending) return pending

  pending = new Promise((resolve, reject) => {
    let script
    let settled = false
    const timeout = setTimeout(() => finish(null), 15000)

    function finish(api) {
      if (settled) return
      settled = true
      clearTimeout(timeout)
      if (api) {
        resolve(api)
      } else {
        script?.remove()
        reject(new Error('Turnstile script could not be loaded'))
      }
    }

    function ready() {
      const api = window.turnstile
      if (!api?.render || typeof api.ready !== 'function') {
        finish(null)
        return
      }
      try {
        api.ready(() => finish(api))
      } catch {
        finish(null)
      }
    }

    if (window.turnstile?.render) {
      ready()
      return
    }
    script = document.createElement('script')
    script.src = scriptUrl
    script.async = true
    script.onload = ready
    script.onerror = () => finish(null)
    document.head.appendChild(script)
  }).finally(() => {
    pending = undefined
  })

  return pending
}
