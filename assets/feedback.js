// Answers of PDF Downloader users go to the owner's own table. This file never reads the extension, its ID
// or the address of the page. The only thing it keeps in the tab is the mark of a test.
const endpoint = 'https://script.google.com/macros/s/AKfycbxN6GL-feLQ_T-hXRCWE6QDUsxY89M_6vyYRtR_h7BwQhZRhS5JgLkk-FtXuLUyK6-n/exec';

// ?test-answers writes to a separate sheet, which no summary includes. The links of the guide drop the
// mark from the address, so the tab remembers it: a test must never become a real answer.
const testKey = 'welcomeplugin.feedback.test';
let test = new URLSearchParams(location.search).has('test-answers');
try {
  if (test) sessionStorage.setItem(testKey, '1');
  else test = sessionStorage.getItem(testKey) === '1';
} catch {
  // Without storage only the page opened with the mark itself is a test.
}
document.documentElement.toggleAttribute('data-test-answers', test);

export const pageLanguage = () => document.documentElement.lang.replace('-', '_');

// One record per view of the page. Every later send replaces the earlier one, a late reply cannot undo it.
export function startRecord(kind) {
  const id = crypto.randomUUID();
  let step = 0;
  return async data => {
    const response = await fetch(endpoint, {
      method: 'POST',
      // Plain text needs no preflight request, which this service cannot answer.
      body: JSON.stringify({id, step: ++step, kind, set: test ? 'test' : 'live', lang: pageLanguage(), ...data}),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      // The table answers in a few seconds. Whoever closes the tab before that has answered all the same.
      keepalive: true,
      signal: AbortSignal.timeout(20_000),
    });
    const reply = response.ok ? await response.json() : null;
    // "Thank you" appears only after the table has confirmed the row.
    if (reply?.stored !== true) throw new Error('Not stored');
  };
}

// Only the name of a site is kept, even when a whole address was pasted.
export function siteName(text) {
  const word = text.trim();
  if (/\s/.test(word)) return word.slice(0, 100);
  return word.replace(/^[a-z][a-z\d+.-]*:\/\//i, '').replace(/^[^@/?#]*@/, '').replace(/[/?#:].*$/, '').replace(/^www\./i, '').toLowerCase().slice(0, 253);
}
