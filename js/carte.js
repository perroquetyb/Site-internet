/* Carte complète (Boissons, Cocktails, Sans alcool) sur une seule page : rendu + animations (maquette 1 validée). */
I18N.apply();
(() => {
  const box = document.getElementById('carte');
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const letters = (t) => '<span aria-hidden="true">' + [...t].map((c, i) =>
    c === ' ' ? ' ' : `<span class="ch" style="--c:${i}">${esc(c)}</span>`).join('') + '</span><span class="sr" style="position:absolute;left:-9999px">' + esc(t) + '</span>';
  const band = (id, t) => `<section class="band reveal" id="${id}"><h2 class="band-title">${letters(t)}</h2><div class="rule"></div></section>`;
  const cap = (s) => s.charAt(0) + s.slice(1).toLowerCase();

  const desc = (c) => (I18N.lang === 'en' && c.description_en) || c.description || '';
  // Bloc « à la une » en haut de la carte : happy hour + cocktail du moment.
  function une(infos, cocks) {
    const happy = (I18N.lang === 'en' && infos.happy_hour_en) || infos.happy_hour;
    const c = cocks.find((x) => x.id === infos.cocktail_moment && x.dispo);
    if (!happy && !c) return '';
    let h = '<section class="une reveal">';
    if (happy) h += `<p class="une-happy">${esc(happy)}</p>`;
    if (c) h += `<a class="une-moment" href="#c-${esc(c.id)}">${c.photo_url ? `<img src="${esc(c.photo_url)}" alt="">` : ''}<span><span class="une-k">${esc(I18N.t('Cocktail du moment'))}</span><span class="une-n">${esc(c.nom)}</span>${c.prix != null ? `<span class="une-p">${formatPrix(c.prix)}</span>` : ''}</span></a>`;
    return h + '</section>';
  }

  function commonPrice(items) {
    if (items.some((c) => c.prix === null || c.prix === undefined)) return null;
    return items.every((c) => Number(c.prix) === Number(items[0].prix)) ? items[0].prix : null;
  }
  let k = 0;
  const flat = [];
  const glass = (n) => `<svg width="46" height="46" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <defs><clipPath id="gc${n}"><path d="M8 8h24L20 22z"/></clipPath></defs>
    <g clip-path="url(#gc${n})"><g class="liq"><path class="wave" d="M-40 12q5-2.5 10 0t10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0V30H-40z" fill="rgba(232,196,126,.55)"/>
    <circle class="bub" cx="17" cy="20" r=".9" fill="#fff1c9"/><circle class="bub b2" cx="22" cy="19" r=".7" fill="#fff1c9"/></g></g>
    <path d="M8 8h24L20 22z" stroke="#d9b46c" stroke-width="1.4" stroke-linejoin="round"/><path d="M20 22v10M14 33h12" stroke="#d9b46c" stroke-width="1.4" stroke-linecap="round"/></svg>`;
  // Recherche / filtres : chaque produit et cocktail porte ses étiquettes (data-f) et son texte (data-q).
  const sansAccent = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const tagsProduit = (p) => {
    const t = [p.categorie];
    const s = `${p.sous_categorie || ''} ${p.unite || ''} ${p.nom || ''}`;
    if (/shooter/i.test(s)) t.push('shooters');
    if (/bouteille/i.test(s)) t.push('bouteilles');
    if (p.categorie === 'sans-alcool' || /sans alcool/i.test(p.nom || '')) t.push('sans-alcool');
    if (badges[p.id] === 'nouveau') t.push('nouveautes');
    return t.join(' ');
  };
  const prow = (p, i) => `<div class="row prod" data-f="${esc(tagsProduit(p))}" data-q="${esc(sansAccent(`${p.nom} ${p.sous_categorie || ''} ${p.unite || ''}`))}" style="--i:${i};--d:${i % 2 ? 1 : -1}"><span class="nm">${esc(p.nom)}${p.unite ? `<span class="un">${esc(p.unite)}</span>` : ''}${badge(p)}</span><span class="lead"></span><span class="price" data-v="${p.prix ?? ''}">${formatPrix(p.prix)}</span></div>`;

  // Badges « Nouveau », « Coup de cœur », « Maison » choisis par le gérant (infos.badges = { id: clé }).
  let badges = {};
  const BADGES = { nouveau: 'Nouveau', coeur: 'Coup de cœur', maison: 'Maison' };
  const badge = (c) => (BADGES[badges[c.id]] ? `<span class="bdg ${badges[c.id]}">${esc(I18N.t(BADGES[badges[c.id]]))}</span>` : '');

  function card(c, common) {
    const n = k++;
    flat.push({ ...c, prixAffiche: common !== null ? common : c.prix });
    const f = ['cocktails', c.section === 'sans-alcool' ? 'sans-alcool' : '', badges[c.id] === 'nouveau' ? 'nouveautes' : ''].filter(Boolean).join(' ');
    return `<article class="card" id="c-${esc(c.id)}" data-f="${f}" data-q="${esc(sansAccent(`${c.nom} ${c.classique || ''} ${desc(c)}`))}" style="--k:${n}"><button class="ph" data-i="${n}" aria-label="Voir la photo de ${esc(c.nom)} en plein écran">${c.photo_url ? `<img src="${esc(c.photo_url)}" alt="" loading="lazy">` : glass(n)}<span class="zoom" aria-hidden="true">⤢</span></button><div class="ct">
      <div class="l1"><span class="cn">${esc(c.nom)}</span>${badge(c)}</div>
      ${c.classique ? `<div class="cl">${esc(c.classique)}</div>` : ''}
      <div class="cd">${esc(desc(c))}</div>
      ${common === null ? `<div class="row" style="padding:6px 0 0;min-height:0;--i:0"><span class="lead"></span><span class="price" data-v="${c.prix ?? ''}">${formatPrix(c.prix)}</span></div>` : ''}
    </div></article>`;
  }

  function cocktailSections(list, cocktails) {
    let h = '';
    for (const s of list) {
      const items = cocktails.filter((c) => c.section === s.id);
      if (!items.length) continue;
      const common = commonPrice(items);
      h += `<section class="sec reveal" id="${s.id}"><div class="sec-head"><h3 class="sec-title">${letters(cap(I18N.secTitle(s)))}${common !== null ? `<span class="tag">${formatPrix(common).replace(',00', '')}</span>` : ''}</h3><div class="rule"></div></div>`;
      h += items.map((c) => card(c, common)).join('') + '</section>';
    }
    return h;
  }

  function renderBoissons(produits) {
    let h = '';
    for (const cat of CATEGORIES) {
      const items = produits.filter((p) => p.categorie === cat.id);
      if (!items.length) continue;
      h += `<section class="sec reveal" id="cat-${cat.id}"><div class="sec-head"><h3 class="sec-title">${letters(cap(I18N.catTitle(cat)))}</h3><div class="rule"></div></div><div class="grp">`;
      // D'abord les produits sans sous-catégorie, puis chaque sous-catégorie dans l'ordre d'apparition.
      const subs = [''];
      items.forEach((p) => { if (p.sous_categorie && !subs.includes(p.sous_categorie)) subs.push(p.sous_categorie); });
      let i = 0;
      for (const sub of subs) {
        const list = items.filter((x) => (x.sous_categorie || '') === sub);
        if (!list.length) continue;
        if (sub) h += `<div class="sub">${esc(sub)}</div>`;
        for (const p of list) h += prow(p, i++);
      }
      h += '</div></section>';
    }
    return h ? band('boissons', I18N.t('Boissons')) + h : '';
  }

  function renderCocktails(cocktails) {
    const a = cocktailSections(SECTIONS.filter((s) => s.alcool), cocktails);
    const b = cocktailSections(SECTIONS.filter((s) => !s.alcool), cocktails);
    if (!a && !b) return '';
    return band('cocktails', I18N.t('Cocktails')) + a + (b ? '<div class="band" style="padding-top:36px"></div>' + b : '');
  }

  /* Prix qui roule */
  function roll(el) {
    const v = parseFloat(el.dataset.v);
    if (isNaN(v)) return;
    const t0 = performance.now(), d = 1100;
    const step = (t) => {
      const q = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - q, 3);
      el.textContent = formatPrix(v * e);
      if (q < 1) requestAnimationFrame(step); else el.textContent = formatPrix(v);
    };
    requestAnimationFrame(step);
  }

  function animate() {
    if (reduce || !('IntersectionObserver' in window)) return;
    root.classList.add('anim');
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        if (!e.isIntersecting) continue;
        const t = e.target;
        t.classList.add('in');
        if (t.classList.contains('band') || t.id === 'sans-alcool') fly();
        t.querySelectorAll('.row').forEach((r) => r.classList.add('in'));
        t.querySelectorAll('.price').forEach(roll);
        io.unobserve(t);
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    box.querySelectorAll('.reveal, .card').forEach((n) => io.observe(n));
    // Lignes de prix : observées une à une pour que le décalage suive le défilement
    box.querySelectorAll('.reveal .row').forEach((n) => {
      if (n.closest('.card')) return;
      const o = new IntersectionObserver((es) => {
        if (es[0].isIntersecting) { n.classList.add('in'); const p = n.querySelector('.price'); if (p) roll(p); o.disconnect(); }
      }, { threshold: 0.3 });
      o.observe(n);
    });
  }

  /* Défilement : progression, onglets, halo */
  const top = document.getElementById('top');
  const tabs = [...document.querySelectorAll('.tab')];
  const local = tabs.filter((t) => t.dataset.t);
  const ind = document.getElementById('ind');
  const hero = document.getElementById('hero');
  let cards = [], vel = 0, lastY = scrollY;

  function onScroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    root.style.setProperty('--prog', max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0);
    root.style.setProperty('--halo-y', (innerHeight * 0.2 + (max > 0 ? scrollY / max : 0) * innerHeight * 0.6) + 'px');
    const line = top.offsetHeight + innerHeight * 0.3;
    let cur = local[0].dataset.t;
    for (const t of local) {
      const el = document.getElementById(t.dataset.t);
      if (el && el.offsetParent !== null && !el.classList.contains('cache') && el.getBoundingClientRect().top <= line) cur = t.dataset.t;
    }
    for (const t of local) {
      const on = t.dataset.t === cur;
      t.classList.toggle('on', on);
      if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    }
    const on = local.find((t) => t.dataset.t === cur);
    if (on) { ind.style.width = (on.offsetWidth * .56) + 'px'; ind.style.transform = `translateX(${on.offsetLeft + on.offsetWidth * .22}px)`; }
    hero.style.setProperty('--hs', Math.min(1, scrollY / 280).toFixed(3));
    const mid = innerHeight * 0.55;
    for (const c of cards) {
      const r = c.getBoundingClientRect();
      if (r.bottom < -50 || r.top > innerHeight + 50) continue;
      const d = Math.abs(r.top + r.height / 2 - mid) / (innerHeight * 0.6);
      c.style.setProperty('--f', Math.max(0, 1 - d * d).toFixed(3));
    }
    vel += (scrollY - lastY) * 0.5; lastY = scrollY;
  }

  /* Visionneuse photo des cocktails */
  const lb = document.getElementById('lb');
  if (lb) {
    let cur = 0, lastFocus = null, x0 = null;
    const show = (i) => {
      const n = flat.length; cur = (i + n) % n; const c = flat[cur];
      document.getElementById('lb-count').textContent = (cur + 1) + ' / ' + n;
      document.getElementById('lb-name').textContent = c.nom;
      document.getElementById('lb-sub').textContent = [c.classique, c.prixAffiche != null ? formatPrix(c.prixAffiche) : ''].filter(Boolean).join(' · ');
      document.getElementById('lb-desc').textContent = desc(c);
      document.getElementById('lb-photo').innerHTML = c.photo_url
        ? `<img src="${esc(c.photo_url)}" alt="Photo du cocktail ${esc(c.nom)}">`
        : glass('lb' + cur) + '<span>' + esc(I18N.t('Photo bientôt disponible')) + '</span>';
    };
    const openLb = (i) => { lastFocus = document.activeElement; show(i); lb.hidden = false; requestAnimationFrame(() => lb.classList.add('open')); document.body.style.overflow = 'hidden'; document.getElementById('lb-close').focus(); };
    const closeLb = () => { lb.classList.remove('open'); document.body.style.overflow = ''; setTimeout(() => { lb.hidden = true; }, 350); if (lastFocus) lastFocus.focus(); };
    box.addEventListener('click', (e) => { const b = e.target.closest('.ph'); if (b) openLb(Number(b.dataset.i)); });
    document.getElementById('lb-close').addEventListener('click', closeLb);
    document.getElementById('lb-prev').addEventListener('click', () => show(cur - 1));
    document.getElementById('lb-next').addEventListener('click', () => show(cur + 1));
    lb.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLb(); if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
    lb.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); x0 = null; });
  }

  const flyer = document.getElementById('flyer');
  function fly() { flyer.classList.remove('go'); void flyer.offsetWidth; flyer.classList.add('go'); }
  // lettres de l'intro
  const hp = document.querySelector('.hero p');
  hp.innerHTML = [...hp.textContent].map((c, i) => c === ' ' ? ' ' : `<span class="hl" style="--c:${i}">${esc(c)}</span>`).join('');

  /* Toucher : lumière qui suit le doigt + onde dorée */
  function touchFx() {
    if (reduce) return;
    const pos = (el, e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    box.addEventListener('pointermove', (e) => {
      const c = e.target.closest('.card'); if (!c) return;
      const [x, y] = pos(c, e); c.style.setProperty('--mx', x + 'px'); c.style.setProperty('--my', y + 'px'); c.classList.add('lit');
    });
    box.addEventListener('pointerout', (e) => {
      const c = e.target.closest('.card, .row');
      if (c && !c.contains(e.relatedTarget)) setTimeout(() => c.classList.remove('lit'), 500);
    });
    box.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('.card') || e.target.closest('.row'); if (!el) return;
      const [x, y] = pos(el, e);
      if (el.classList.contains('card')) { el.style.setProperty('--mx', x + 'px'); el.style.setProperty('--my', y + 'px'); }
      el.classList.add('lit');
      const s = document.createElement('span'); s.className = 'rip'; s.style.left = x + 'px'; s.style.top = y + 'px';
      el.appendChild(s); setTimeout(() => s.remove(), 950);
      setTimeout(() => el.classList.remove('lit'), 1400);
    });
    box.addEventListener('pointerover', (e) => { const r = e.target.closest('.row'); if (r && e.pointerType === 'mouse') r.classList.add('lit'); });
  }
  let tick = false;
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; onScroll(); }); } }, { passive: true });
  addEventListener('resize', () => { root.style.setProperty('--hh', top.offsetHeight + 'px'); onScroll(); });

  /* Particules dorées lentes */
  function particles() {
    if (reduce) return;
    const cv = document.getElementById('fx'), cx = cv.getContext('2d');
    let w, h; const dpr = Math.min(2, devicePixelRatio || 1);
    const fit = () => { w = innerWidth; h = innerHeight; cv.width = w * dpr; cv.height = h * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    fit(); addEventListener('resize', fit);
    const N = innerWidth < 600 ? 22 : 36;
    const ps = Array.from({ length: N }, () => ({ x: Math.random() * w, y: Math.random() * h, r: .6 + Math.random() * 1.6, v: .08 + Math.random() * .22, a: Math.random() * 6.28, o: .15 + Math.random() * .4 }));
    (function loop() {
      vel *= 0.9;
      // effet élastique : les cartes visibles traînent un peu selon la vitesse du défilement
      for (const c of cards) {
        const r = c.getBoundingClientRect();
        if (r.bottom < 0 || r.top > h) { if (c._l) { c._l = 0; c.style.setProperty('--lag', '0px'); } continue; }
        const l = Math.max(-16, Math.min(16, -vel * (0.4 + r.top / h) * 0.9));
        if (Math.abs(l - (c._l || 0)) > 0.2) { c._l = l; c.style.setProperty('--lag', l.toFixed(1) + 'px'); }
      }
      if (!document.hidden) {
        cx.clearRect(0, 0, w, h);
        for (const p of ps) {
          p.y -= p.v + vel * p.r * 0.08; p.a += .01; p.x += Math.sin(p.a) * .15;
          if (p.y < -5) { p.y = h + 5; p.x = Math.random() * w; }
          if (p.y > h + 5) { p.y = -5; p.x = Math.random() * w; }
          cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283);
          cx.fillStyle = `rgba(232,196,126,${p.o * (.6 + .4 * Math.sin(p.a * 2))})`; cx.fill();
        }
      }
      requestAnimationFrame(loop);
    })();
  }

  // Filtres proposés (seulement ceux qui ont au moins une boisson).
  const FILTRES = [['', 'Tout'], ['sans-alcool', 'Sans alcool'], ['cocktails', 'Cocktails'], ['bieres', 'Bières'], ['vins', 'Vins'], ['spiritueux', 'Spiritueux'], ['shooters', 'Shooters'], ['bouteilles', 'Bouteilles'], ['nouveautes', 'Nouveautés']];
  let filtreHtml = '';
  function outils() { return filtreHtml; }
  // Noms proposés en complétant ce qu'on tape (boissons et cocktails, sans doublon).
  let noms = [];
  function preparerOutils(prods, cocks) {
    const vus = new Set();
    noms = [...prods, ...cocks].map((x) => String(x.nom || '').trim()).filter((n) => n && !vus.has(sansAccent(n)) && vus.add(sansAccent(n)));
    const tous = [...prods.map(tagsProduit), ...cocks.map((c) => ['cocktails', c.section === 'sans-alcool' ? 'sans-alcool' : '', badges[c.id] === 'nouveau' ? 'nouveautes' : ''].join(' '))].join(' ');
    const chips = FILTRES.filter(([v]) => !v || new RegExp('(^|\\s)' + v + '(\\s|$)').test(tous));
    filtreHtml = `<div class="outils" role="search">
      <label class="cherche"><span class="sr" style="position:absolute;left:-9999px">${esc(I18N.t('Rechercher une boisson ou un cocktail'))}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
        <input type="search" id="cherche" placeholder="${esc(I18N.t('Rechercher une boisson ou un cocktail'))}…" autocomplete="off" enterkeyhint="search"
          role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sugg">
      </label>
      <ul class="sugg" id="sugg" role="listbox" aria-label="${esc(I18N.t('Suggestions'))}" hidden></ul>
      <div class="chips" role="group" aria-label="${esc(I18N.t('Filtrer la carte'))}">${chips.map(([v, t], i) => `<button type="button" class="chip" data-filtre="${v}" aria-pressed="${i === 0}">${esc(I18N.t(t))}</button>`).join('')}</div>
      <p class="compte" id="compte" aria-live="polite"></p>
    </div>`;
  }
  // Applique la recherche et le filtre : cache ce qui ne correspond pas, et les titres devenus vides.
  let filtre = '';
  function filtrer() {
    const q = sansAccent(document.getElementById('cherche').value.trim());
    const actif = !!(q || filtre);
    root.classList.toggle('filtre', actif);
    let n = 0;
    box.querySelectorAll('.prod, .card').forEach((el) => {
      const ok = (!filtre || (' ' + el.dataset.f + ' ').includes(' ' + filtre + ' ')) && (!q || q.split(/\s+/).every((m) => el.dataset.q.includes(m)));
      el.classList.toggle('cache', !ok);
      if (ok) n++;
    });
    // Sous-titres (Vodkas — 4 cl…) : cachés s'ils n'ont plus de produit visible jusqu'au suivant.
    box.querySelectorAll('.sub').forEach((s) => {
      let el = s.nextElementSibling, vu = false;
      while (el && !el.classList.contains('sub')) { if (el.classList.contains('prod') && !el.classList.contains('cache')) { vu = true; break; } el = el.nextElementSibling; }
      s.classList.toggle('cache', !vu);
    });
    box.querySelectorAll('.sec').forEach((s) => s.classList.toggle('cache', !s.querySelector('.prod:not(.cache), .card:not(.cache)')));
    box.querySelectorAll('.band, .une').forEach((b) => b.classList.toggle('cache', actif));
    document.getElementById('aucun').hidden = n > 0;
    document.getElementById('compte').textContent = actif ? `${n} ${I18N.t(n > 1 ? 'résultats' : 'résultat')}` : '';
    onScroll();
  }

  // Suggestions : d'abord les noms qui commencent par le texte, puis ceux dont un mot commence par lui, puis le reste.
  let sIndex = -1, sListe = [];
  function suggerer() {
    const inp = document.getElementById('cherche'), ul = document.getElementById('sugg');
    const q = sansAccent(inp.value.trim());
    sIndex = -1;
    if (q.length < 2) { fermerSugg(); return; }
    const rang = (n) => { const s = sansAccent(n); if (s.startsWith(q)) return 0; if (s.split(/[\s'’–-]+/).some((m) => m.startsWith(q))) return 1; return s.includes(q) ? 2 : -1; };
    sListe = noms.map((n) => [n, rang(n)]).filter(([, r]) => r >= 0).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0], 'fr')).slice(0, 6).map(([n]) => n);
    if (!sListe.length || (sListe.length === 1 && sansAccent(sListe[0]) === q)) { fermerSugg(); return; }
    const gras = (n) => { const s = sansAccent(n), k = s.indexOf(q); return k < 0 ? esc(n) : esc(n.slice(0, k)) + '<b>' + esc(n.slice(k, k + q.length)) + '</b>' + esc(n.slice(k + q.length)); };
    ul.innerHTML = sListe.map((n, i) => `<li role="option" id="sg-${i}" data-i="${i}" aria-selected="false">${gras(n)}</li>`).join('');
    ul.hidden = false; inp.setAttribute('aria-expanded', 'true');
  }
  function fermerSugg() {
    const inp = document.getElementById('cherche'), ul = document.getElementById('sugg');
    if (!ul) return;
    ul.hidden = true; ul.innerHTML = ''; sIndex = -1; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant');
  }
  function choisirSugg(i) {
    const inp = document.getElementById('cherche');
    inp.value = sListe[i]; fermerSugg(); filtrer();
    const premier = box.querySelector('.prod:not(.cache), .card:not(.cache)');
    if (premier) premier.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function surligner(i) {
    const inp = document.getElementById('cherche');
    sIndex = (i + sListe.length) % sListe.length;
    document.querySelectorAll('#sugg li').forEach((li, k) => li.setAttribute('aria-selected', String(k === sIndex)));
    inp.setAttribute('aria-activedescendant', 'sg-' + sIndex);
  }

  (async () => {
    try {
      const [prods, cocks, infos] = await Promise.all([Api.produits(), Api.cocktails(), Api.infos().catch(() => ({}))]);
      try { badges = JSON.parse(infos.badges || '{}') || {}; } catch (e) { badges = {}; }
      preparerOutils(prods.filter((p) => p.dispo), cocks.filter((c) => c.dispo));
      const html = renderBoissons(prods.filter((p) => p.dispo)) + renderCocktails(cocks.filter((c) => c.dispo));
      box.innerHTML = html ? une(infos, cocks) + outils() + html + `<p class="msg aucun" id="aucun" hidden>${esc(I18N.t('Aucune boisson ne correspond.'))}</p>` : '<p class="msg">' + esc(I18N.t('La carte arrive bientôt.')) + '</p>';
    } catch (e) {
      console.error(e);
      box.innerHTML = '<p class="msg">' + esc(I18N.t('Impossible de charger la carte. Réessayez dans un instant.')) + '</p>';
      return;
    }
    root.style.setProperty('--hh', top.offsetHeight + 'px');
    cards = [...box.querySelectorAll('.card')];
    const ch = document.getElementById('cherche');
    if (ch) {
      ch.addEventListener('input', () => { filtrer(); suggerer(); });
      ch.addEventListener('keydown', (e) => {
        const ouvert = !document.getElementById('sugg').hidden;
        if (e.key === 'ArrowDown' && ouvert) { e.preventDefault(); surligner(sIndex + 1); }
        else if (e.key === 'ArrowUp' && ouvert) { e.preventDefault(); surligner(sIndex - 1); }
        else if (e.key === 'Enter') { if (ouvert && sIndex >= 0) { e.preventDefault(); choisirSugg(sIndex); } else { fermerSugg(); ch.blur(); } }
        else if (e.key === 'Escape') fermerSugg();
      });
      ch.addEventListener('blur', () => setTimeout(fermerSugg, 150));
      // pointerdown : choisir avant que le champ perde le focus
      document.getElementById('sugg').addEventListener('pointerdown', (e) => { const li = e.target.closest('[data-i]'); if (li) { e.preventDefault(); choisirSugg(+li.dataset.i); } });
      box.addEventListener('click', (e) => {
        const b = e.target.closest('[data-filtre]'); if (!b) return;
        filtre = b.dataset.filtre;
        box.querySelectorAll('[data-filtre]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        filtrer();
        const o = box.querySelector('.outils'); if (o && o.getBoundingClientRect().top < 0) o.scrollIntoView({ block: 'start' });
      });
    }
    onScroll();
    try { animate(); particles(); touchFx(); } catch (e) { console.error(e); root.classList.remove('anim'); }
    if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  })();
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
