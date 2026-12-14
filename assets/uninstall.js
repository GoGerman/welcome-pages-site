// Select only one form. Never forward browser parameters, extension IDs or saved preferences.
function supportedLanguage(tag) {
  const language = tag?.toLowerCase().split(/[-_]/, 1)[0];
  return language === 'ru' || language === 'en' ? language : null;
}

function languageForSurvey() {
  const override = new URLSearchParams(location.search).get('lang');
  const requested = supportedLanguage(override);
  if (requested) return requested;
  if (override !== 'auto') {
    try {
      const saved = supportedLanguage(localStorage.getItem('welcomeplugin.language'));
      if (saved) return saved;
    } catch {
      // Browser storage can be disabled. The survey does not require it.
    }
  }
  return [...(navigator.languages || []), navigator.language].map(supportedLanguage).find(Boolean) || 'en';
}

const language = languageForSurvey();
const toggle = document.querySelector('.language');
if (language === 'ru') {
  document.documentElement.lang = 'ru';
  for (const element of document.querySelectorAll('[data-ru]')) {
    element.textContent = element.dataset.ru;
  }
  toggle.lang = 'en';
  toggle.hreflang = 'en';
  toggle.href = '?lang=en';
}
toggle.hidden = false;

// Keep the direct links in HTML for visitors who cannot load scripts or the Google iframe.
// Use the same public responder link for the embed, never the editor URL.
const links = document.querySelectorAll('.direct a');
const direct = Array.from(links).find(link => link.lang === language);
const url = new URL(direct.href);
if (url.origin === 'https://docs.google.com' && /^\/forms\/d\/e\/[\w-]+\/viewform$/.test(url.pathname)) {
  for (const link of links) link.hidden = link !== direct;
  url.search = '?embedded=true&hl=' + language;
  const frame = document.createElement('iframe');
  frame.title = document.title;
  frame.referrerPolicy = 'no-referrer';
  frame.src = url.href;
  document.querySelector('.survey').prepend(frame);
}
