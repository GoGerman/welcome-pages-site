// The optional question of the PDF Downloader guide, right under its first block. No free text, no address of the page,
// no ID of the extension. The answer goes to the owner's own table, see feedback.js.
import {startRecord} from './feedback.js';

// Kept in this tab until it is closed, only after an answer. A new question gets a new name.
const doneKey = 'welcomeplugin.survey.next-feature-1';
const section = document.querySelector('[data-survey]');

function finishedBefore() {
  try {
    return sessionStorage.getItem(doneKey) !== null;
  } catch {
    return false;
  }
}

function start() {
  const ask = section.querySelector('.survey-ask');
  const options = section.querySelector('fieldset');
  const sendButton = section.querySelector('.survey-send');
  const nudge = section.querySelector('[data-nudge]');
  const thanks = section.querySelector('.survey-thanks');
  const status = section.querySelector('[role="status"]');
  const parts = Array.from(section.querySelectorAll('[data-when]'), element => ({element, states: element.dataset.when.split(' ')}));
  const send = startRecord('question');
  // The browser asks not to be counted: a view stays here, an answer is sent on purpose.
  const uncounted = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  let state;
  let seen = false;
  let failed = 0;

  // The four ideas stand in a random order, once per view of the page.
  const ideas = Array.from(section.querySelectorAll('[data-idea]'));
  for (let last = ideas.length - 1; last > 0; last--) {
    const pick = Math.floor(Math.random() * (last + 1));
    [ideas[last], ideas[pick]] = [ideas[pick], ideas[last]];
  }
  options.prepend(...ideas);

  const busy = () => state === 'sending' || state === 'retrying';
  function show(next) {
    state = next;
    for (const {element, states} of parts) element.hidden = !states.includes(next);
    options.disabled = busy();
    // Not "disabled" while sending: that would take the keyboard focus away.
    sendButton.setAttribute('aria-disabled', String(busy()));
    // A changed caption of a focused button is not read out by itself.
    status.textContent = busy() ? sendButton.innerText : '';
  }

  // Half of the block for a whole second in a visible tab, once per view of the page.
  let timer;
  let half = false;
  const observer = new IntersectionObserver(entries => {
    half = entries.at(-1).intersectionRatio >= .5;
    watch();
  }, {threshold: .5});
  function watch() {
    clearTimeout(timer);
    if (!half || document.hidden) return;
    timer = setTimeout(() => {
      seen = true;
      stopWatching();
      if (!uncounted) void send({seen: true}).catch(() => {});
    }, 1000);
  }
  function stopWatching() {
    clearTimeout(timer);
    observer.disconnect();
    document.removeEventListener('visibilitychange', watch);
  }

  // When the icon gets pinned, the guide changes by itself and the first block, above the question, gets shorter.
  // Whoever is answering at that moment keeps the question in place. Nobody else is scrolled.
  let place = 0;
  function notePlace() {
    place = section.getBoundingClientRect().top;
  }
  const guideChange = new MutationObserver(() => {
    const {top, height} = section.getBoundingClientRect();
    const answering = ['chosen', 'sending', 'failed', 'retrying'].includes(state);
    const inView = place > -height / 2 && place < innerHeight - height / 2;
    // With one of these marks the person has pressed the switch, and the guide goes to its own top.
    const pressed = ['#pin', '#usage'].includes(location.hash);
    if (answering && inView && !pressed) window.scrollBy({top: top - place, behavior: 'instant'});
    notePlace();
  });

  function finish() {
    stopWatching();
    try {
      sessionStorage.setItem(doneKey, 'answered');
    } catch {
      // Without storage the question works, but a reload shows it again.
    }
    // The reply can take seconds. Whoever has moved on to another part of the page stays there.
    const here = document.activeElement === document.body || section.contains(document.activeElement);
    // The block gets shorter. Hold its height for a moment: the second click of a double click
    // must not land on a link that has just moved under the pointer.
    const {top, height} = section.getBoundingClientRect();
    const lower = sendButton.getBoundingClientRect().top - ask.getBoundingClientRect().top;
    section.style.minHeight = height + 'px';
    // On a phone the top of the block is above the screen by now: the last words take the button's place.
    if (top < 0) thanks.style.marginTop = lower + 'px';
    show('answered');
    setTimeout(() => { section.style.minHeight = thanks.style.marginTop = '0px'; }, 500);
    if (here) thanks.focus({preventScroll: true});
    else status.textContent = thanks.textContent;
  }

  options.addEventListener('change', () => {
    nudge.hidden = true;
    show('chosen');
  });

  sendButton.addEventListener('click', async () => {
    if (busy()) return;
    if (state === 'idle') {
      // Hidden and shown again, so that a second press is read out too.
      nudge.hidden = true;
      requestAnimationFrame(() => { nudge.hidden = state !== 'idle'; });
      return;
    }
    show(state === 'failed' ? 'retrying' : 'sending');
    try {
      await send({seen, failed, answer: options.querySelector('input:checked').value});
    } catch {
      failed++;
      show('failed');
      return;
    }
    finish();
  });
  // A held Enter would press the button dozens of times a second.
  sendButton.addEventListener('keydown', event => { if (event.repeat) event.preventDefault(); });

  show('idle');
  section.hidden = false;
  notePlace();
  window.addEventListener('scroll', notePlace, {passive: true});
  window.addEventListener('resize', notePlace);
  observer.observe(section);
  document.addEventListener('visibilitychange', watch);
  guideChange.observe(section.closest('[data-welcome]'), {attributeFilter: ['data-mode']});
}

if (section && !finishedBefore()) start();
