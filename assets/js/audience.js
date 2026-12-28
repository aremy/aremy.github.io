// Audience measurement (Google Analytics 4), after the one of aremy/deputies:
//   - nothing is loaded or stored before the visitor agrees; refusing is as easy as accepting;
//   - it is asked again after six months, and can be changed at any time on /cookies/.
(() => {
  // "googletag" in _config.yml. Empty: no measurement, no question.
  const ID = document.currentScript.dataset.id
  if (!ID) return
  // Anywhere else, events stay in window.dataLayer: nothing goes to Google.
  const ONLINE = location.hostname === 'aremy.github.io'
  const KEY = 'home-audience', SIX_MONTHS = 182 * 864e5, THIRTEEN_MONTHS = 395 * 86400

  const banner = document.querySelector('#cookies')
  const manage = document.querySelector('#manage-cookies')

  function read() {
    try { const c = JSON.parse(localStorage.getItem(KEY)); return c && Date.now() - c.date < SIX_MONTHS ? c.choice : null } catch { return null }
  }
  let choice = read()

  function gtag() { window.dataLayer.push(arguments) } // Google expects `arguments`, not an array

  // The home page sends French browsers to /fr/ and passes the site they come from in the address.
  let from = ''
  try { from = document.referrer ? new URL(document.referrer).origin + '/' : '' } catch { /* unreadable */ }
  if (location.hash.startsWith('#from=')) {
    try { from = new URL(decodeURIComponent(location.hash.slice(6))).origin + '/' } catch { /* unreadable */ }
    history.replaceState(null, '', location.pathname + location.search)
  }

  let started = false
  function begin() {
    window[`ga-disable-${ID}`] = false
    if (started) return
    started = true
    window.dataLayer = window.dataLayer || []
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' })
    // Before 'js': Google's script starts there and ignores what is set later.
    gtag('set', { page_location: location.origin + location.pathname + location.search, page_referrer: from, send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, cookie_expires: THIRTEEN_MONTHS, cookie_update: false })
    gtag('js', new Date())
    gtag('config', ID)
    gtag('event', 'page_view')
    if (!ONLINE) return
    const s = document.createElement('script')
    s.async = true
    s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`
    document.head.append(s)
  }

  function end() {
    window[`ga-disable-${ID}`] = true
    for (const cookie of document.cookie.split('; ')) {
      const name = cookie.split('=')[0]
      if (/^_ga/.test(name)) for (const domain of ['', `;domain=${location.hostname}`]) document.cookie = `${name}=;max-age=0;path=/${domain}`
    }
  }

  function choose(answer) {
    choice = answer
    try { localStorage.setItem(KEY, JSON.stringify({ choice, date: Date.now() })) } catch { /* private browsing: for this page only */ }
    banner.hidden = true
    if (choice === 'yes') begin(); else end()
  }

  // Capture: the click is hidden from Google's "enhanced measurement", which would count it twice.
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]')
    if (choice !== 'yes' || !a || !/^https?:$/.test(a.protocol)) return
    if (a.dataset.project) gtag('event', 'project_opened', { project: a.dataset.project })
    else if (a.hostname !== location.hostname) {
      e.stopImmediatePropagation()
      gtag('event', 'external_link_opened', { external_site: a.hostname })
    }
  }, true)

  banner.querySelectorAll('[data-choice]').forEach((b) => b.addEventListener('click', () => choose(b.dataset.choice)))
  if (manage) {
    manage.addEventListener('click', () => { banner.hidden = false; banner.querySelector('button').focus() })
    manage.hidden = false
  }

  if (choice === 'yes') begin()
  // A browser that says "do not track me" (GPC) has already answered. The 404 page never asks.
  banner.hidden = !!choice || !!navigator.globalPrivacyControl || 'quiet' in banner.dataset
})()
