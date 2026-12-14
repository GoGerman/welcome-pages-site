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

  const apply = byId('apply-fixes');
  const reset = byId('reset-demo');
  apply.addEventListener('click', () => render(true));
  reset.addEventListener('click', () => render(false));
  window.addEventListener('welcome-language', translate);
  translate();
  byId('comparison').hidden = false;
  apply.disabled = false;
  reset.disabled = false;
})();
