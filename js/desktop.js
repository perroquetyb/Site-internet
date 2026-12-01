// Version ordinateur (V2) : menu en haut, pied de page large et mise en page sur plusieurs colonnes.
// Tout ce qui est ajouté porte la classe « v2 » : caché sur téléphone (style.css / carte.css), affiché par desktop.css
// (chargée seulement au-dessus de 1024 px). Les pages ne sont réorganisées qu'en largeur ordinateur : le mobile ne change pas.
window.Desktop = (() => {
  const LARGE = matchMedia('(min-width: 1024px)');
  let fait = false, reorganise = false, minuteur = 0;
  const t = (s) => (window.I18N ? I18N.t(s) : s);
  const $ = (s, r = document) => r.querySelector(s);

  const nom = (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '') || 'index';
  const page = { '': 'index', index: 'index', boissons: 'carte', cocktails: 'carte', soirees: 'soirees', privatisation: 'privatisation' }[nom] || nom;

  const LIENS = [
    ['boissons.html', 'Carte des boissons', 'carte'],
    ['boissons.html#cocktails', 'Cocktails', 'cocktails'],
    ['soirees.html', 'Soirées & cours de danse', 'soirees'],
    ['privatisation.html', 'Privatiser le bar', 'privatisation'],
  ];
  const IG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg>';
  const FB = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h-2a4 4 0 0 0-4 4v3H7v4h2v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h2z"/></svg>';
  const PIN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';

  function menu() {
    const h = document.createElement('header');
    h.className = 'v2 v2-menu' + (page === 'carte' ? ' v2-menu-fixe' : '');
    h.innerHTML = `<div class="v2-in">
      <a class="v2-marque" href="index.html" aria-label="Le Perroquet, accueil"><img src="img/logo.webp" alt="" width="30" height="70"><span><b>LE PERROQUET</b><small data-i18n>COCKTAIL BAR</small></span></a>
      <nav class="v2-liens" aria-label="Menu">${LIENS.map(([href, txt, cle]) => `<a href="${href}"${cle === page || (cle === 'carte' && page === 'carte' && !location.hash) ? ' aria-current="page"' : ''} data-i18n>${txt}</a>`).join('')}</nav>
      <div class="v2-droite">
        <div class="v2-lang" role="group" aria-label="Langue / Language"><button type="button" data-lang="fr">FR</button><button type="button" data-lang="en">EN</button></div>
        <a class="v2-resa" id="v2-resa" href="index.html#contact" hidden data-i18n>Réserver une table</a>
      </div></div>`;
    return h;
  }

  function pied() {
    const f = document.createElement('footer');
    f.className = 'v2 v2-pied';
    const l = document.querySelector('link[href*="style.css?v="], link[href*="carte.css?v="]');
    const v = l ? l.getAttribute('href').split('v=')[1] : '';
    f.innerHTML = `<div class="v2-in">
      <div class="v2-col v2-col-marque">
        <img src="img/logo.webp" alt="" width="44" height="104">
        <div><b>LE PERROQUET</b><small data-i18n>COCKTAIL BAR</small>
        <address>16, Petite rue Franche<br>71000 Mâcon</address>
        <a class="v2-lien-or" href="https://www.google.com/maps/dir/?api=1&destination=16+Petite+rue+Franche+71000+Macon+France" target="_blank" rel="noopener">${PIN}<span data-i18n>Itinéraire</span></a></div>
      </div>
      <nav class="v2-col" aria-label="Pages"><h2 data-i18n>Le Perroquet</h2>
        <a href="index.html" data-i18n>Accueil</a>${LIENS.map(([href, txt]) => `<a href="${href}" data-i18n>${txt}</a>`).join('')}
      </nav>
      <div class="v2-col"><h2 data-i18n>Suivez-nous</h2>
        <a href="https://instagram.com/perroquet.by" target="_blank" rel="noopener">${IG}<span>@perroquet.by</span></a>
        <a href="https://www.facebook.com/profile.php?id=61586075830285" target="_blank" rel="noopener">${FB}<span>Facebook</span></a>
      </div>
      <div class="v2-col"><h2 data-i18n>Infos pratiques</h2>
        <a href="mentions-legales.html" data-i18n>Mentions légales</a>
        <a href="admin.html" data-i18n>Espace gérant</a>
        ${v ? `<span class="v2-version">V.2.${v}</span>` : ''}
      </div></div>
      <p class="v2-alcool" data-i18n>L'abus d'alcool est dangereux pour la santé, à consommer avec modération.</p>`;
    return f;
  }

  // Bouton « Réserver une table » : WhatsApp du bar, sinon téléphone (mêmes règles que l'accueil).
  async function reserver() {
    const b = $('#v2-resa'); if (!b || !window.Api) return;
    try {
      const infos = await Api.infos();
      const intl = (n) => { const d = String(n || '').replace(/[^\d+]/g, ''); return d.startsWith('+') ? d : d.startsWith('0') ? '+33' + d.slice(1) : d ? '+' + d : ''; };
      const tel = intl(infos.telephone), wa = intl(infos.whatsapp);
      if (wa) { b.href = `https://wa.me/${wa.slice(1)}?text=${encodeURIComponent(t('Bonjour, je voudrais réserver une table au Perroquet.'))}`; b.target = '_blank'; b.rel = 'noopener'; }
      else if (tel) b.href = 'tel:' + tel;
      else return;
      b.hidden = false;
    } catch (e) { /* le bouton reste caché */ }
  }

  // Regroupe des éléments existants dans un nouveau bloc (les écouteurs et les identifiants sont conservés).
  function regrouper(classe, elements, avant) {
    const els = elements.filter(Boolean);
    if (!els.length) return null;
    const d = document.createElement('div');
    d.className = classe;
    (avant || els[0]).before(d);
    els.forEach((e) => d.append(e));
    return d;
  }

  function miseEnPage() {
    if (fait) return;
    fait = true;
    document.documentElement.classList.add('v2-large');
    reorganise = page === 'index' || page === 'privatisation';
    if (page === 'index') {
      const g = regrouper('v2-hero-g', ['.logo-img', '.brand', '#open', '#message', '.ctas', '#happy', '#moment', '#contact'].map((s) => $(s)));
      if (g) regrouper('v2-hero', [g, $('#agenda')], g);
      regrouper('v2-infos', [$('#horaires'), $('#plan')]);
    }
    if (page === 'privatisation') {
      const cote = regrouper('v2-cote', ['#demande', '#dispo', '#form', '#done'].map((s) => $(s)));
      const debut = $('.priv h1'), fin = $('.priv-faq');
      if (cote && debut) {
        const princ = [];
        for (let e = debut; e && e !== cote; e = e.nextElementSibling) princ.push(e);
        const p = regrouper('v2-princ', princ);
        if (p) regrouper('v2-deux', [p, cote], p);
      }
      if (fin) fin.previousElementSibling && fin.previousElementSibling.tagName === 'H2' && regrouper('v2-faq', [fin.previousElementSibling, fin]);
    }
  }

  function init() {
    if (page === 'admin' || page === 'chevalet') return;
    const h = menu(), f = pied();
    document.body.prepend(h);
    document.body.append(f);
    if (window.I18N) { I18N.apply(h); I18N.apply(f); }
    if (LARGE.matches) { miseEnPage(); reserver(); }
    // Fenêtre agrandie : on passe en version ordinateur. Fenêtre rétrécie après réorganisation de la page :
    // on recharge (sauf si on quitte déjà la page) pour retrouver exactement la version téléphone.
    LARGE.addEventListener('change', () => {
      clearTimeout(minuteur);
      if (LARGE.matches) { miseEnPage(); reserver(); }
      else if (reorganise) minuteur = setTimeout(() => location.reload(), 400);
    });
    addEventListener('beforeunload', () => clearTimeout(minuteur));
    addEventListener('pagehide', () => clearTimeout(minuteur));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  return { large: () => LARGE.matches };
})();
