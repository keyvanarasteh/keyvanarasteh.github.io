// Opt-in Google Analytics 4. Nothing is requested from Google until the visitor allows it.
(() => {
  const id = 'G-F7CFZGY87C';
  const origin = 'https://keyvanarasteh.github.io';
  const key = 'keyvan-analytics:v1';
  const prefix = 'kasga';
  if (location.origin !== origin) return;

  const denied = { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
  const copy = {
    en: { title: 'Optional analytics', body: 'Allow Google Analytics to count visits to this site? It stays off unless you allow it.', allow: 'Allow analytics', deny: 'Decline', open: 'Analytics settings', privacy: 'Privacy', unsaved: 'The browser could not save your choice. Analytics are off.' },
    tr: { title: 'İsteğe bağlı analitik', body: 'Google Analytics bu siteye yapılan ziyaretleri saysın mı? İzin vermedikçe kapalıdır.', allow: 'Analitiğe izin ver', deny: 'Reddet', open: 'Analitik ayarları', privacy: 'Gizlilik', unsaved: 'Tarayıcı tercihini kaydedemedi. Analitik kapalı.' }
  };

  let script;
  // Set once the tag has run in this document. A page visit is counted at most once.
  let configured = false;
  let unsaved = false;
  let loadFailed = false;
  const saved = () => { try { return localStorage.getItem(key); } catch { return 'unavailable'; } };

  function clearCookies() {
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.trim().split('=', 1)[0];
      if (name !== `${prefix}_ga` && !name.startsWith(`${prefix}_ga_`)) continue;
      document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
      document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax; Domain=${location.hostname}`;
    }
  }

  function stop() {
    window[`ga-disable-${id}`] = true;
    script?.remove();
    script = undefined;
    clearCookies();
  }

  // Campaign data can be read from the document URL, so query and fragment visits are skipped.
  const eligible = () => !location.search && !location.hash && navigator.onLine;
  const allowed = () => !unsaved && saved() === 'granted' && eligible();
  const page = () => ({ page_location: origin + location.pathname, page_referrer: 'about:blank', page_title: document.title, ignore_referrer: true });

  function gtag() { window.dataLayer.push(arguments); }

  function view() {
    window[`ga-disable-${id}`] = false;
    gtag('event', 'page_view', { ...page(), send_to: id });
  }

  function load() {
    if (script || !allowed()) return;
    if (configured) {
      // Consent was granted again. This visit has already been counted.
      window[`ga-disable-${id}`] = false;
      return;
    }
    loadFailed = false;
    window[`ga-disable-${id}`] = false;
    window.dataLayer ??= [];
    gtag('consent', 'default', denied);
    const pending = (script = document.createElement('script'));
    pending.async = true;
    pending.referrerPolicy = 'no-referrer';
    pending.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    // A failed or superseded request must not block the next attempt.
    pending.onerror = () => {
      pending.remove();
      if (pending !== script) return;
      script = undefined;
      loadFailed = true;
    };
    pending.onload = () => {
      if (pending !== script) return;
      if (!allowed()) return stop();
      configured = true;
      const settings = { ...page(), send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, cookie_prefix: prefix, cookie_path: '/', cookie_domain: location.hostname };
      gtag('consent', 'update', { ...denied, analytics_storage: 'granted' });
      // The tag configures itself on `js`, so global settings must come first.
      gtag('set', settings);
      gtag('js', new Date());
      gtag('config', id, settings);
      view();
    };
    document.head.append(pending);
  }

  const panel = document.createElement('section');
  panel.className = 'consent';
  panel.hidden = true;
  panel.setAttribute('aria-labelledby', 'consent-title');
  panel.innerHTML = '<h2 id="consent-title"></h2><p></p><p role="status"></p><div><button type="button" data-choice="granted"></button><button type="button" data-choice="denied"></button><a href="/privacy/"></a></div>';
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'text-button consent-open';

  function translate() {
    const text = copy[document.documentElement.lang === 'tr' ? 'tr' : 'en'];
    panel.querySelector('h2').textContent = text.title;
    panel.querySelector('p').textContent = text.body;
    panel.querySelector('[role="status"]').textContent = unsaved ? text.unsaved : '';
    panel.querySelector('[data-choice="granted"]').textContent = text.allow;
    panel.querySelector('[data-choice="denied"]').textContent = text.deny;
    panel.querySelector('a').textContent = text.privacy;
    open.textContent = text.open;
  }

  panel.addEventListener('click', (event) => {
    const value = event.target.dataset?.choice;
    if (!value) return;
    unsaved = false;
    try {
      localStorage.setItem(key, value);
    } catch {
      unsaved = true;
      try { localStorage.removeItem(key); } catch { /* Storage is blocked. */ }
    }
    translate();
    // Keep the panel open to say why nothing changed.
    panel.hidden = !unsaved;
    if (!unsaved && value === 'granted') load();
    else stop();
  });
  open.addEventListener('click', () => { panel.hidden = false; panel.querySelector('button').focus(); });

  translate();
  new MutationObserver(translate).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  document.body.append(panel);
  document.querySelector('.footer-social')?.append(open);
  // Applies a choice made in another tab, or while this page sat in the back-forward cache.
  function synchronize() {
    const choice = saved();
    // An unreadable choice still shows the prompt, which then explains why it cannot be saved.
    panel.hidden = choice === 'granted' || choice === 'denied';
    if (choice === 'granted') load();
    else stop();
  }
  addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== null) return;
    // A choice another tab could save replaces this tab's failed write.
    unsaved = false;
    translate();
    synchronize();
  });
  addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    const counted = configured;
    synchronize();
    // Returning with Back or Forward is a new visit.
    if (counted && allowed()) view();
  });
  // Offline visits are not queued or replayed.
  addEventListener('offline', () => { window[`ga-disable-${id}`] = true; });
  // Retry only a request that failed. Pages opened offline are not replayed.
  addEventListener('online', () => { if (loadFailed) load(); });
  synchronize();
})();
