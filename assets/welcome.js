const page = document.querySelector('[data-welcome]');
const params = new URLSearchParams(location.search);
const id = params.get('id');
const routes = {meta: '/meta/', bulk: '/bulk/'};
const pairedGuide = page && window.top === window && /^[a-p]{32}$/.test(id ?? '') &&
  location.origin === 'https://welcomeplugin.com' && location.pathname === routes[document.body.dataset.project];

function sendMessage(message) {
  const runtime = window.chrome?.runtime;
  if (typeof runtime?.sendMessage !== 'function') return Promise.resolve();
  return new Promise(resolve => {
    const deadline = setTimeout(resolve, 2000);
    try {
      runtime.sendMessage(id, message, response => {
        clearTimeout(deadline);
        resolve(runtime.lastError ? undefined : response);
      });
    } catch {
      clearTimeout(deadline);
      resolve();
    }
  });
}

// Keep plain links usable even when the catalogue or its module cannot load.
// Only the language goes into a demo URL. Remember the guide mode in this tab.
const example = document.querySelector('[data-demo-link]');
const back = document.querySelector('[data-demo-back]');
const guideLink = example ?? back;
if (guideLink) {
  const lang = params.get('lang');
  const target = new URL(guideLink.href);
  if (/^[a-z]{2,3}(?:[-_][a-z0-9]{2,3})?$/i.test(lang ?? '')) target.searchParams.set('lang', lang);
  const modeKey = 'welcomeplugin.mode.' + (back ? target.pathname : location.pathname);
  if (back) {
    try {
      const mode = sessionStorage.getItem(modeKey);
      sessionStorage.removeItem(modeKey);
      if (mode === 'pin' || mode === 'usage') target.hash = mode;
    } catch { /* Private storage may be disabled. */ }
  }
  guideLink.href = target.pathname + target.search + target.hash;

  if (example) example.addEventListener('click', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    try { sessionStorage.setItem(modeKey, page.dataset.mode); } catch { /* Use the ordinary guide. */ }
  });
}

// Bulk File Downloader only accepts getPinState. Never message either extension from the demo.
const languageRequest = pairedGuide && document.body.dataset.project === 'meta' ? sendMessage : null;
void import('./locale.js').then(({startLanguages}) => startLanguages(languageRequest), () => {});

if (page) {
  const hint = params.get('pinned');
  const hintedMode = hint === '1' ? 'usage' : 'pin';
  let liveMode;
  let pollTimer;
  let generation = 0;
  let checking = false;

  function manualMode() {
    const mode = location.hash.slice(1);
    if (mode === 'pin' || mode === 'usage') return mode;
  }

  function render() {
    page.dataset.mode = manualMode() ?? liveMode ?? hintedMode;
    if (page.dataset.mode === 'usage') {
      // The long guide can extend below Chrome's lazy-loading threshold.
      for (const picture of page.querySelectorAll('#usage img[loading="lazy"]')) picture.loading = 'eager';
    }
  }

  async function poll(current) {
    if (checking) return;
    checking = true;
    const response = await sendMessage({type: 'getPinState'});
    checking = false;
    if (current !== generation) {
      syncPolling();
      return;
    }
    const mode = typeof response?.pinned === 'boolean' ? (response.pinned ? 'usage' : 'pin') : undefined;
    // A timeout is not evidence of an unpinned or missing extension.
    if (document.hidden || manualMode() || !mode) return;
    liveMode = mode;
    render();
    pollTimer = setTimeout(() => poll(current), 1500);
  }

  function syncPolling() {
    clearTimeout(pollTimer);
    const current = ++generation;
    if (!document.hidden && !manualMode() && pairedGuide &&
        typeof window.chrome?.runtime?.sendMessage === 'function') {
      void poll(current);
    }
  }

  function locationChanged() {
    render();
    syncPolling();
  }

  page.dataset.interactive = '';
  locationChanged();
  window.addEventListener('hashchange', locationChanged);
  window.addEventListener('focus', () => { if (!checking) syncPolling(); });
  document.addEventListener('visibilitychange', syncPolling);
  window.addEventListener('pageshow', event => {
    if (event.persisted) locationChanged();
  });

  page.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    if (!link.classList.contains('mode-switch') || event.defaultPrevented ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    history.pushState(null, '', link.hash);
    locationChanged();
    page.querySelector('h1')?.focus({preventScroll: true});
    window.scrollTo(0, 0);
  }, {capture: true});
}

if (guideLink) {
  // Chrome can adjust touch targets towards nearby links. Check the contact itself.
  const missedTouches = new Set();
  const linkAt = target => target.closest?.('a[href], button, summary');
  const hits = (link, point) => link.contains(document.elementFromPoint(point.clientX, point.clientY));
  document.addEventListener('pointerdown', event => {
    const control = linkAt(event.target);
    if (control && !hits(control, event)) event.preventDefault();
  }, {capture: true});
  document.addEventListener('touchstart', event => {
    const link = linkAt(event.target);
    for (const touch of event.changedTouches) {
      if (link && !hits(link, touch)) missedTouches.add(touch.identifier);
    }
  }, {capture: true, passive: true});
  document.addEventListener('touchend', event => {
    const link = linkAt(event.target);
    for (const touch of event.changedTouches) {
      if ((missedTouches.delete(touch.identifier) || (link && !hits(link, touch))) && event.cancelable) {
        event.preventDefault();
      }
    }
  }, {capture: true, passive: false});
  document.addEventListener('touchcancel', event => {
    for (const touch of event.changedTouches) missedTouches.delete(touch.identifier);
  }, {capture: true, passive: true});

  document.addEventListener('click', event => {
    const link = linkAt(event.target);
    if (!link) return;
    if (event.detail > 0 && !hits(link, event)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, {capture: true});
}
