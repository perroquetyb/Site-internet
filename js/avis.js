// Avis Google : note de la fiche, avis choisis par le gérant, liens « Voir les avis » et « Laisser un avis ».
// Utilisé par l'accueil et la page « Privatiser le bar ». Rien n'est chargé depuis Google (aucun cookie).
window.Avis = (() => {
  const { t, lang } = window.I18N || { t: (x) => x, lang: 'fr' };
  const PLACE = (window.PERROQUET_CONFIG && window.PERROQUET_CONFIG.googlePlaceId) || '';
  const lienAvis = () => PLACE ? `https://search.google.com/local/reviews?placeid=${PLACE}` : '';
  const lienLaisser = () => PLACE ? `https://search.google.com/local/writereview?placeid=${PLACE}` : '';
  const etoiles = (n) => {
    const k = Math.max(0, Math.min(5, Math.round(Number(n) || 0)));
    return '★★★★★'.slice(0, k) + '☆☆☆☆☆'.slice(0, 5 - k);
  };

  // Première lettre du prénom, en majuscule (pastille dorée à la place d'une photo).
  const initiale = (nom) => (String(nom).trim().match(/\p{L}/u) || ['?'])[0].toLocaleUpperCase('fr');

  function lire(infos) {
    let a = [];
    try { a = JSON.parse((infos && infos.avis) || '[]') || []; } catch (e) { a = []; }
    return a.filter((x) => x && String(x.texte || '').trim());
  }

  // Remplit el ; renvoie false s'il n'y a rien à montrer (ni note, ni avis, ni fiche).
  function afficher(el, infos) {
    const note = String((infos && infos.avis_note) || '').trim().replace('.', lang === 'en' ? '.' : ',');
    const nb = parseInt(infos && infos.avis_nombre, 10) || 0;
    const avis = lire(infos);
    if (!PLACE && !note && !avis.length) return false;
    const val = Number(note.replace(',', '.'));
    let h = '';
    if (note) {
      h += `<a class="avis-note" href="${esc(lienAvis())}" target="_blank" rel="noopener">
        <b>${esc(lang === 'en' ? note.replace(',', '.') : note)}</b>
        <span class="avis-et" aria-hidden="true">${etoiles(val)}</span>
        <span>${nb ? `${nb} ${t('avis Google')}` : t('sur Google')}</span></a>`;
    }
    if (avis.length) {
      h += '<div class="avis-liste">' + avis.slice(0, 2).map((a) => {
        const txt = (lang === 'en' && a.texte_en) || a.texte;
        const lien = lienAvis();
        return `<${lien ? `a href="${esc(lien)}" target="_blank" rel="noopener" aria-label="${esc(t('Lire l\'avis en entier sur Google'))}"` : 'figure'} class="avis-carte">
          <div class="avis-et" aria-label="${esc(String(a.note || 5))} / 5">${etoiles(a.note || 5)}</div>
          ${a.nom ? `<figcaption class="avis-auteur"><span class="avis-pp" aria-hidden="true">${esc(initiale(a.nom))}</span><b>${esc(a.nom)}</b></figcaption>` : ''}
          <blockquote>« ${esc(txt)} »</blockquote>
          ${lien ? `<span class="avis-lire">${esc(t('Lire la suite'))} →</span></a>` : '</figure>'}`;
      }).join('') + '</div>';
    }
    if (PLACE) {
      h += `<div class="duo">
        <a class="btn gold" href="${esc(lienLaisser())}" target="_blank" rel="noopener">${esc(t('Laisser un avis'))}</a>
        <a class="btn" href="${esc(lienAvis())}" target="_blank" rel="noopener">${esc(t('Voir tous les avis'))}</a></div>`;
    }
    el.innerHTML = h;
    return true;
  }

  return { afficher, lire, lienLaisser, lienAvis, etoiles };
})();
