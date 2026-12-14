(() => {
  // Use the same nodes for each cycle. No extension API or network request is needed.
  const byId = id => document.getElementById(id);
  const head = document.head;
  const schema = head.querySelector('script[type="application/ld+json"]');
  const originalTitle = document.title;
  const originalJSON = schema.textContent;
  const description = document.createElement('meta');
  description.name = 'description';
  const picture = document.createElement('meta');
  picture.setAttribute('property', 'og:image');
  picture.content = new URL('pottery.jpg', document.baseURI).href;

  function snippet() {
    const fields = 'meta[name="robots"], title, meta[name="description"], meta[property="og:image"], script[type="application/ld+json"]';
    return Array.from(head.querySelectorAll(fields), tag => tag.outerHTML).join('\n');
  }
  byId('source-code').textContent = snippet();

  function render(fixed) {
    const heading = byId('workshop-title').textContent;
    const text = byId('description').textContent;
    if (fixed) {
      document.title = heading + ' Mica — ' + byId('subtitle').textContent;
      description.content = text;
      if (!description.isConnected) schema.before(description, picture);
      schema.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: document.title,
        description: text,
        image: picture.content,
        url: head.querySelector('link[rel="canonical"]').href,
        inLanguage: document.documentElement.lang,
      }, null, 2);
    } else {
      document.title = originalTitle;
      description.remove();
      picture.remove();
      schema.textContent = originalJSON;
    }

    document.body.dataset.state = fixed ? 'fixed' : 'initial';
    byId('original-state').hidden = fixed;
    byId('fixed-state').hidden = !fixed;
    byId('task').hidden = fixed;
    byId('error-path').hidden = fixed;
    byId('change-path').hidden = !fixed;
    byId('rescan').hidden = !fixed;
    byId('changes').hidden = !fixed;
    for (const [field, value] of [
      ['title', document.title], ['description', text], ['image', picture.content], ['json', 'WebPage'],
    ]) {
      const node = byId(field + '-note');
      node.hidden = !fixed;
      node.textContent = fixed ? value : '';
    }
    byId('current-code').textContent = snippet();
  }

  function translate() {
    // Social metadata is complete except for the deliberately missing image.
    head.querySelector('meta[property="og:title"]').content = byId('workshop-title').textContent + ' · Mica';
    head.querySelector('meta[property="og:description"]').content = byId('description').textContent;
    render(document.body.dataset.state === 'fixed');
  }

  // Reject nearby taps that Chrome may have adjusted onto a button or link.
  let start;
  function hit(point) {
    // Chrome can round a fractional edge toward a tap. Check the actual CSS rectangle as well.
    const target = document.elementFromPoint(point.clientX, point.clientY)?.closest('button, a, select, summary');
    if (!target) return null;
    const { left, right, top, bottom } = target.getBoundingClientRect();
    return point.clientX >= left && point.clientX < right && point.clientY >= top && point.clientY < bottom ? target : null;
  }
  document.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? hit(event.touches[0]) : null;
  }, { capture: true, passive: true });
  document.addEventListener('touchend', event => {
    const target = event.target.closest('button, a, select, summary');
    if (target && event.cancelable && (start !== target || event.changedTouches.length !== 1 || hit(event.changedTouches[0]) !== target)) {
      event.preventDefault();
    }
    start = null;
  }, { capture: true, passive: false });
  document.addEventListener('touchcancel', () => { start = null; }, true);

  const apply = byId('apply-fixes');
  const reset = byId('reset-demo');
  apply.addEventListener('click', event => {
    render(true);
    if (event.detail === 0) reset.focus({ preventScroll: true });
  });
  reset.addEventListener('click', event => {
    render(false);
    if (event.detail === 0) apply.focus({ preventScroll: true });
  });
  window.addEventListener('welcome-language', translate);
  translate();
  byId('comparison').hidden = false;
  apply.disabled = false;
  reset.disabled = false;
})();
