const catalog = document.querySelector('#catalog');

function destination(path, free) {
  if (!path) return null;
  const url = new URL(path, document.baseURI);
  if (free && url.origin === location.origin) return url.href;
  if (!free && url.protocol === 'mailto:') return url.href;
  return url.protocol === 'https:' ? url.href : null;
}

function sealedOffer(link, name) {
  const pocket = document.createElement('div');
  pocket.className = 'offer-pocket';
  const seal = document.createElement('button');
  seal.type = 'button';
  seal.className = 'offer-seal';
  seal.setAttribute('aria-label', `Reveal offer for ${name}`);
  seal.innerHTML = '<span><strong>PULL TO OPEN →</strong><small>or tap the seal</small></span>';
  link.inert = true;
  pocket.append(link, seal);

  let start = null;
  let ignoreClick = false;
  function open() {
    link.inert = false;
    seal.style.setProperty('--pull', '108%');
    seal.style.pointerEvents = 'none';
    seal.tabIndex = -1;
    link.focus({preventScroll:true});
    seal.setAttribute('aria-hidden', 'true');
  }
  seal.addEventListener('click', event => {
    if (!ignoreClick || event.detail === 0) open();
    ignoreClick = false;
  });
  seal.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    ignoreClick = false;
    start = event.clientX;
    seal.setPointerCapture(event.pointerId);
    seal.classList.add('dragging');
  });
  seal.addEventListener('pointermove', event => {
    if (start === null || !event.isPrimary) return;
    const dx = Math.max(0, event.clientX - start);
    seal.style.setProperty('--pull', `${Math.min(dx, pocket.clientWidth)}px`);
  });
  function release(event) {
    if (start === null || !event.isPrimary) return;
    const dx = event.clientX - start;
    start = null;
    seal.classList.remove('dragging');
    ignoreClick = Math.abs(dx) > 8 || event.type === 'pointercancel';
    if (event.type === 'pointerup' && dx >= pocket.clientWidth * 0.32) open();
    else seal.style.removeProperty('--pull');
  }
  seal.addEventListener('pointerup', release);
  seal.addEventListener('pointercancel', release);
  return pocket;
}

async function loadCatalog() {
  const response = await fetch('products.txt');
  if (!response.ok) throw new Error('Catalog unavailable');
  const sections = new Map();
  for (const line of (await response.text()).split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    const [section, name, price, path] = line.split('|').map(field => field.trim());
    if (!section || !name || !price) continue;
    const free = price.toLowerCase() === 'free';
    let href = null;
    if (price.toLowerCase() !== 'coming soon') {
      try { href = destination(path, free); } catch { /* Incomplete listing. */ }
    }
    if (!sections.has(section)) {
      const group = document.createElement('section');
      const title = document.createElement('h2');
      title.textContent = section;
      const grid = document.createElement('div');
      grid.className = 'projects-grid';
      group.append(title, grid);
      sections.set(section, {group, grid});
    }
    const card = document.createElement('article');
    card.className = 'glass project-body';
    const badge = document.createElement('p');
    badge.className = 'section-eyebrow';
    badge.textContent = href ? price : 'Coming soon';
    const title = document.createElement('h3');
    title.textContent = name;
    card.append(badge, title);
    if (href) {
      const link = document.createElement('a');
      link.className = 'portfolio-button portfolio-button-primary';
      link.textContent = free ? 'Open free resource →' : 'Buy now ↗';
      if (href.startsWith('mailto:')) link.textContent = 'Buy via email ↗';
      link.href = href;
      card.append(sealedOffer(link, name));
    }
    sections.get(section).grid.append(card);
  }
  catalog.replaceChildren(...Array.from(sections.values(), entry => entry.group));
  if (!sections.size) catalog.textContent = 'New resources are coming soon.';
}

loadCatalog().catch(() => {
  catalog.textContent = 'The catalog could not be loaded. Please refresh to try again.';
});
