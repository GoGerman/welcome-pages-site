// The picker of these pages shows the language itself, also while it follows the browser.
const select = document.querySelector('[data-language-select]');
const current = document.querySelector('[data-language-current]');

window.addEventListener('welcome-language', ({detail}) => {
  const option = Array.from(select?.options ?? []).find(({value}) => value === detail.locale);
  if (!option || !current) return;
  current.textContent = option.text;
  current.lang = option.lang;
});
