// Galerie « L'ambiance » : carrousel qu'on fait défiler du doigt + visionneuse plein écran.
// Utilisée par l'accueil et la page « Privatiser le bar ».
window.Galerie = (() => {
  const { t, lang } = window.I18N || { t: (x) => x, lang: 'fr' };
  const legende = (g) => (lang === 'en' && g.legende_en) || g.legende || '';

  function lire(infos) {
    let g = [];
    try { g = JSON.parse((infos && infos.galerie) || '[]') || []; } catch (e) { g = []; }
    return g.filter((x) => x && x.url);
  }

  // Visionneuse : une seule pour la page, créée à la première ouverture.
  let box, items = [], cur = 0, x0 = null;
  function creerVisionneuse() {
    box = document.createElement('div');
    box.className = 'gal-box';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', t('Photos'));
    box.innerHTML = `<button class="gal-x" type="button" aria-label="${esc(t('Fermer'))}">×</button>
      <button class="gal-nav prev" type="button" aria-label="${esc(t('Photo précédente'))}">‹</button>
      <figure><img alt=""><figcaption></figcaption></figure>
      <button class="gal-nav next" type="button" aria-label="${esc(t('Photo suivante'))}">›</button>
      <div class="gal-count" aria-live="polite"></div>`;
    document.body.appendChild(box);
    box.querySelector('.gal-x').addEventListener('click', fermer);
    box.querySelector('.prev').addEventListener('click', () => aller(-1));
    box.querySelector('.next').addEventListener('click', () => aller(1));
    box.addEventListener('click', (e) => { if (e.target === box) fermer(); });
    box.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 50) aller(dx < 0 ? 1 : -1);
    });
    document.addEventListener('keydown', (e) => {
      if (box.hidden) return;
      if (e.key === 'Escape') fermer();
      if (e.key === 'ArrowRight') aller(1);
      if (e.key === 'ArrowLeft') aller(-1);
    });
  }
  function montrer() {
    const g = items[cur];
    box.querySelector('img').src = g.url;
    box.querySelector('img').alt = legende(g) || t('Ambiance au Perroquet');
    box.querySelector('figcaption').textContent = legende(g);
    box.querySelector('.gal-count').textContent = `${cur + 1} / ${items.length}`;
    box.querySelectorAll('.gal-nav').forEach((b) => { b.hidden = items.length < 2; });
  }
  function aller(d) { cur = (cur + d + items.length) % items.length; montrer(); }
  let retour = null;
  function ouvrir(list, k) {
    if (!box) creerVisionneuse();
    items = list; cur = k; retour = document.activeElement;
    montrer();
    box.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    box.querySelector('.gal-x').focus();
  }
  function fermer() {
    box.hidden = true;
    document.documentElement.style.overflow = '';
    if (retour) retour.focus();
  }

  // Carrousel dans le conteneur donné ; renvoie false s'il n'y a aucune photo.
  function afficher(conteneur, list) {
    if (!conteneur || !list.length) return false;
    conteneur.innerHTML = `<div class="gal-track">${list.map((g, k) => `<button type="button" class="gal-item" data-k="${k}">
        <img src="${esc(g.url)}" width="800" height="1000" decoding="async" alt="${esc(legende(g) || t('Ambiance au Perroquet'))}" loading="${k < 2 ? 'eager' : 'lazy'}">
        ${legende(g) ? `<span class="gal-leg">${esc(legende(g))}</span>` : ''}</button>`).join('')}</div>
      ${list.length > 1 ? `<div class="gal-foot"><button type="button" class="gal-arrow" data-d="-1" aria-label="${esc(t('Photo précédente'))}">‹</button>
        <span class="gal-pos">1 / ${list.length}</span>
        <button type="button" class="gal-arrow" data-d="1" aria-label="${esc(t('Photo suivante'))}">›</button></div>` : ''}`;
    const track = conteneur.querySelector('.gal-track');
    const pos = conteneur.querySelector('.gal-pos');
    const pas = () => (track.firstElementChild ? track.firstElementChild.getBoundingClientRect().width + 12 : track.clientWidth);
    const index = () => Math.round(track.scrollLeft / pas());
    track.addEventListener('scroll', () => { if (pos) pos.textContent = `${Math.min(index(), list.length - 1) + 1} / ${list.length}`; }, { passive: true });
    conteneur._gal = { list, track: () => track, pas, index };
    if (conteneur._galEcoute) return true;
    conteneur._galEcoute = true;
    conteneur.addEventListener('click', (e) => {
      const g = conteneur._gal;
      const it = e.target.closest('.gal-item');
      if (it) return ouvrir(g.list, +it.dataset.k);
      const a = e.target.closest('.gal-arrow');
      if (a) g.track().scrollTo({ left: (g.index() + Number(a.dataset.d)) * g.pas(), behavior: 'smooth' });
    });
    return true;
  }

  return { lire, afficher, ouvrir };
})();
