// Affiches présentées en paquet de cartes : on fait glisser (ou on touche) celle du dessus,
// elle passe derrière et la suivante apparaît. La loupe ouvre l'affiche en grand.
// Utilisé par l'accueil et la page « Soirées ».
window.Paquet = (() => {
  const { t } = window.I18N || { t: (x) => x };
  const LOUPE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M11 8v6M8 11h6"/></svg>';

  // list : [{ url, alt }] ; renvoie false s'il n'y a aucune affiche.
  function afficher(conteneur, list) {
    if (!conteneur || !list.length) return false;
    const n = list.length;
    conteneur.innerHTML = `<div class="pile${n > 1 ? '' : ' seule'}" tabindex="0" role="group" aria-roledescription="${esc(t('paquet d\'affiches'))}">
        ${list.map((a, k) => `<div class="carte" data-k="${k}" aria-hidden="${k ? 'true' : 'false'}">
          <img src="${esc(a.url)}" alt="${esc(a.alt || '')}" width="900" height="1200" draggable="false"${k ? ' loading="lazy"' : ''} decoding="async">
          <button type="button" class="carte-loupe" aria-label="${esc(t("Voir l'affiche en grand"))}">${LOUPE}</button></div>`).join('')}
      </div>
      ${n > 1 ? `<div class="pile-pts" aria-hidden="true">${list.map(() => '<span></span>').join('')}</div>
        <p class="pile-aide"><span class="sr-only">${esc(t('Glissez ou touchez l\'affiche pour voir la suivante'))}</span><span class="pile-defile" aria-hidden="true">${`<span>👆 ${esc(t('Glissez ou touchez l\'affiche pour voir la suivante'))}</span><b>✦</b>`.repeat(4)}</span></p>` : ''}`;
    const pile = conteneur.querySelector('.pile');
    const cartes = [...pile.querySelectorAll('.carte')];
    let ordre = list.map((_, k) => k), occupe = false;

    function ranger() {
      ordre.forEach((k, pos) => {
        cartes[k].dataset.pos = Math.min(pos, 3);
        cartes[k].setAttribute('aria-hidden', pos ? 'true' : 'false');
        cartes[k].querySelector('.carte-loupe').tabIndex = pos ? -1 : 0;
      });
      conteneur.querySelectorAll('.pile-pts span').forEach((s, k) => s.classList.toggle('on', k === ordre[0]));
    }
    function suivante(sens = 1) {
      if (n < 2 || occupe) return;
      occupe = true;
      const haut = cartes[ordre[0]];
      haut.classList.add(sens > 0 ? 'part-d' : 'part-g');
      setTimeout(() => {
        haut.classList.remove('part-d', 'part-g');
        ordre.push(ordre.shift());
        ranger();
        occupe = false;
      }, 360);
    }
    const zoom = () => {
      if (window.Galerie && Galerie.ouvrir) Galerie.ouvrir(list.map((a) => ({ url: a.url, legende: '' })), ordre[0]);
      else window.open(list[ordre[0]].url, '_blank', 'noopener');
    };

    // Glisser au doigt ou à la souris : la carte suit le doigt, puis part ou revient.
    let x0 = null, y0 = 0, dx = 0;
    pile.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.carte-loupe') || !e.target.closest('.carte')) return;
      x0 = e.clientX; y0 = e.clientY; dx = 0;
    });
    pile.addEventListener('pointermove', (e) => {
      if (x0 === null) return;
      dx = e.clientX - x0;
      if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - y0)) {
        const haut = cartes[ordre[0]];
        haut.style.transition = 'none';
        haut.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
      }
    });
    const lacher = (e) => {
      if (x0 === null) return;
      const haut = cartes[ordre[0]];
      haut.style.transition = ''; haut.style.transform = '';
      const glisse = Math.abs(dx) > 50;
      x0 = null;
      if (e.type === 'pointercancel') return;
      if (glisse) suivante(dx > 0 ? 1 : -1);
      else if (Math.abs(dx) < 6) { if (n > 1) suivante(1); else zoom(); }
    };
    pile.addEventListener('pointerup', lacher);
    pile.addEventListener('pointercancel', lacher);
    pile.addEventListener('pointerleave', (e) => { if (x0 !== null) lacher(e); });
    pile.addEventListener('click', (e) => { if (e.target.closest('.carte-loupe')) { e.stopPropagation(); zoom(); } });
    pile.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') suivante(1);
      if (e.key === 'ArrowLeft') suivante(-1);
    });
    ranger();
    return true;
  }

  return { afficher };
})();
