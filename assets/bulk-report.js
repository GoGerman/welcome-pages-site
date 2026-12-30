// "Report this site" in the window of PDF Downloader opens this page. The name of the site comes after "#",
// so it never reaches the server with the address. It is sent only when the person presses the button.
import {startRecord, siteName} from './feedback.js';
import {startLanguages} from './locale.js';

const page = document.querySelector('[data-report]');
const form = page.querySelector('form');
const site = form.querySelector('input');
const button = form.querySelector('.send');
const status = page.querySelector('.status');
const stages = Array.from(page.querySelectorAll('[data-when]'), element => ({element, when: element.dataset.when.split(' ')}));
const send = startRecord('site');
let state;

function show(next) {
  state = next;
  for (const {element, when} of stages) element.hidden = !when.includes(next);
  button.setAttribute('aria-disabled', String(next === 'sending'));
  status.textContent = next === 'sending' ? button.innerText : '';
}

try {
  site.value = siteName(decodeURIComponent(location.hash.slice(1)));
} catch {
  // A broken address leaves the field empty.
}
// The name is in the field now, the history of the browser does not need it.
if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (state === 'sending') return;
  const name = siteName(site.value);
  site.value = name;
  if (!name) {
    site.focus();
    return;
  }
  show('sending');
  try {
    await send({site: name});
  } catch {
    show('failed');
    return;
  }
  page.querySelector('[data-saved-site]').textContent = name;
  show('done');
  page.querySelector('.saved h2').focus({preventScroll: true});
});
site.addEventListener('blur', () => { site.value = siteName(site.value); });

show('ask');
page.hidden = false;
void startLanguages();
(site.value ? button : site).focus({preventScroll: true});
