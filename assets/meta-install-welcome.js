(() => {
  const extensionId = 'dnbhdiecmaaemddnnaahfidnemicanhh';
  const marker = 'meta-install-welcome-sent';
  const navigation = performance.getEntriesByType('navigation')[0];

  if (location.origin !== 'https://welcomeplugin.com' || location.pathname !== '/meta/' ||
      new URLSearchParams(location.search).get('id') !== extensionId || location.hash ||
      navigation?.type !== 'navigate' || window.top !== window ||
      navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return;

  async function recordWelcome() {
    try {
      if (sessionStorage.getItem(marker)) return;
      const response = await fetch('https://gateway.umami.is/api/send', {
        method: 'POST',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        keepalive: true,
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          type: 'event',
          payload: {
            website: 'ce854c7c-2d89-4bd9-bdac-9295c2e21e33',
            hostname: 'welcomeplugin.com',
            url: '/meta/',
            name: 'welcome_install',
          },
        }),
      });
      if (response.ok) sessionStorage.setItem(marker, '1');
    } catch {
      // The guide also works with analytics or site storage disabled.
    }
  }

  // A copied install link alone cannot confirm that the extension is present.
  const runtime = window.chrome?.runtime;
  if (typeof runtime?.sendMessage !== 'function') return;
  try {
    runtime.sendMessage(extensionId, {type: 'getWelcomeLanguage'}, response => {
      if (!runtime.lastError && typeof response?.locale === 'string') void recordWelcome();
    });
  } catch {
    // The extension may have been disabled while the guide was opening.
  }
})();
