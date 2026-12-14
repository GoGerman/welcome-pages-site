(() => {
  const button = document.querySelector('#copy-links');
  const copied = document.querySelector('#copied');
  const manual = document.querySelector('#manual');
  const links = document.querySelector('#links');
  // Only URLs from the static collection. The guide and store URLs stay out.
  const text = Array.from(document.querySelectorAll('.grid a[href]'), link => link.href).join('\n');

  button.hidden = false;
  button.addEventListener('click', async () => {
    copied.hidden = manual.hidden = links.hidden = true;
    try {
      await navigator.clipboard.writeText(text);
      copied.hidden = false;
    } catch {
      links.value = text;
      manual.hidden = links.hidden = false;
      links.focus();
      links.select();
    }
  });
})();
