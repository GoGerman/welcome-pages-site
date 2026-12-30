// The page Chrome opens after PDF Downloader is removed. One press on a reason sends it, the rest is optional.
import {startRecord, siteName} from './feedback.js';
import {startLanguages} from './locale.js';

const page = document.querySelector('[data-uninstall]');
const list = page.querySelector('.reasons');
const reasons = Array.from(list.querySelectorAll('button'));
const form = page.querySelector('form');
const label = form.querySelector('label');
const [site, comment] = form.querySelectorAll('input, textarea');
const chosen = page.querySelector('[data-chosen]');
const status = page.querySelector('.status');
const stages = Array.from(page.querySelectorAll('[data-when]'), element => ({element, when: element.dataset.when.split(' ')}));
const extras = Array.from(page.querySelectorAll('[data-for]'), element => ({element, reasons: element.dataset.for.split(' ')}));
const send = startRecord('uninstall');
const asksSite = code => code === 'nf' || code === 'ns';

let state = 'ask';
let reason;

// Whoever reads only the first lines should not always see the same reason first. "Something else" stays last.
for (let last = reasons.length - 2; last > 0; last--) {
  const pick = Math.floor(Math.random() * (last + 1));
  [reasons[last], reasons[pick]] = [reasons[pick], reasons[last]];
}
list.append(...reasons);

function show(next) {
  state = next;
  const busy = next === 'sending' || next === 'sendingMore';
  for (const {element, when} of stages) element.hidden = !when.includes(next);
  for (const {element, reasons: codes} of extras) element.hidden = !codes.includes(reason);
  for (const button of reasons) {
    button.setAttribute('aria-pressed', String(button.value === reason));
    button.toggleAttribute('data-busy', busy && next === 'sending' && button.value === reason);
    button.setAttribute('aria-disabled', String(busy));
  }
  form.querySelector('.send').setAttribute('aria-disabled', String(busy));
  const field = asksSite(reason) ? site : comment;
  site.id = comment.id = '';
  field.id = label.htmlFor = 'more';
  nameReason();
  status.textContent = next === 'sendingMore' ? form.querySelector('.send').innerText : '';
}

function nameReason() {
  chosen.textContent = reasons.find(({value}) => value === reason)?.textContent ?? '';
}

async function choose(code) {
  if (state === 'sending') return;
  const before = reason;
  reason = code;
  if (asksSite(before) !== asksSite(code)) site.value = comment.value = '';
  show('sending');
  try {
    await send({reason});
  } catch {
    show('failed');
    return;
  }
  show(code === 'dn' ? 'done' : 'more');
  page.querySelector('.saved h2').focus({preventScroll: true});
}

list.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) void choose(button.value);
});

page.querySelector('.change').addEventListener('click', () => {
  if (state === 'sendingMore') return;
  show('ask');
  reasons.find(({value}) => value === reason)?.focus();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (state === 'sendingMore') return;
  const field = asksSite(reason) ? site : comment;
  const text = field === site ? siteName(site.value) : comment.value.trim();
  field.value = text;
  if (!text) {
    field.focus();
    return;
  }
  show('sendingMore');
  try {
    await send({reason, [field === site ? 'site' : 'comment']: text});
  } catch {
    show('failedMore');
    return;
  }
  for (const name of page.querySelectorAll('[data-saved-site]')) name.textContent = text;
  show('done');
  page.querySelector('.end').focus({preventScroll: true});
});
site.addEventListener('blur', () => { site.value = siteName(site.value); });

window.addEventListener('welcome-language', nameReason);
show('ask');
page.hidden = false;
void startLanguages();
