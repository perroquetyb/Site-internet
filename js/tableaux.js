// Accueil : « Le mur du Perroquet », les tableaux noirs où les clients écrivent à la craie.
// Les photos viennent du dossier TABLEAUX du Drive du bar (copiées automatiquement par la fonction
// Supabase « tableaux-drive ») et sont rangées dans infos.tableaux : [{ id, url, date, masque }].
// Le mur se fait glisser dans tous les sens, en boucle ; toucher un tableau l'ouvre en grand.
window.Tableaux = (() => {
  const t = (s) => (window.I18N ? I18N.t(s) : s);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MOIS_FR = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const MOIS_EN = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Oct.', 'Nov.', 'Dec.'];
  const ADRESSE = '16, Petite rue Franche, 71000 Mâcon';

  // Date de dépôt affichée « 29 nov. 26 » (année sur deux chiffres)
  function dateCourte(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    const m = (window.I18N && I18N.lang === 'en' ? MOIS_EN : MOIS_FR)[d.getMonth()];
    return `${d.getDate()} ${m} ${String(d.getFullYear()).slice(2)}`;
  }

  function lire(infos) {
    let l = [];
    try { l = JSON.parse((infos && infos.tableaux) || '[]'); } catch (e) { l = []; }
    return (Array.isArray(l) ? l : []).filter((x) => x && x.url && !x.masque)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }

  // Sous ce nombre de tableaux, un mur infini répéterait trop visiblement les mêmes : on les montre en rangée.
  const SEUIL = 15;
  const ouvrirListe = (liste, i) => window.Galerie && Galerie.ouvrir(liste.map((v) => ({ url: v.url, legende: t('Tableau du') + ' ' + dateCourte(v.date) })), i);
  const tuile = (x, i, extra = '', style = '', lazy = false) => `<button type="button" class="tab-tuile" data-i="${i}" ${extra} aria-label="${esc(t('Tableau du') + ' ' + dateCourte(x.date))}" style="${style}">
        <span class="tab-cadre"><img src="${esc(x.url)}" alt="" loading="${lazy ? 'lazy' : 'eager'}" decoding="async" draggable="false"></span>
        <span class="tab-date">${esc(dateCourte(x.date))}</span></button>`;

  // Peu de tableaux : chacun une seule fois, en grand, sur une rangée qu'on fait glisser de gauche à droite.
  function rangee(conteneur, liste) {
    conteneur.classList.add('rangee');
    conteneur.innerHTML = `<div class="tab-fenetre"><div class="tab-plan">${liste.map((x, i) => tuile(x, i, '', `--r:${((i * 37) % 5) - 2}deg`)).join('')}</div></div>
      <div class="tab-astuces" aria-hidden="true">
        <span class="tab-fl g"><svg viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg></span>
        <span class="tab-fl d"><svg viewBox="0 0 24 24"><path d="M10 6l6 6-6 6"/></svg></span>
        <span class="tab-doigt"></span>
      </div>`;
    const f = conteneur.querySelector('.tab-fenetre'), p = conteneur.querySelector('.tab-plan');
    let x = 0, vx = 0, drag = false, px = 0, chemin = 0, visee = null;
    const bornes = () => { const min = Math.min(0, f.clientWidth - p.scrollWidth); return [min, 0]; };
    const pose = () => { const [min, max] = bornes(); x = Math.max(min, Math.min(max, x)); p.style.transform = `translateX(${x}px)`; };
    // Si tout tient dans la largeur, on centre et on retire les astuces
    const ajuste = () => { const libre = f.clientWidth - p.scrollWidth; conteneur.classList.toggle('tient', libre >= 0); p.style.marginLeft = libre > 0 ? libre / 2 + 'px' : '0'; pose(); };
    f.addEventListener('pointerdown', (e) => { drag = true; px = e.clientX; vx = 0; chemin = 0; visee = e.target.closest('.tab-tuile'); f.setPointerCapture(e.pointerId); });
    f.addEventListener('pointermove', (e) => { if (!drag) return; vx = e.clientX - px; chemin += Math.abs(vx); x += vx; px = e.clientX; pose(); if (chemin > 10) conteneur.classList.add('vu'); });
    f.addEventListener('pointerup', () => { drag = false; if (chemin < 8 && visee) { vx = 0; ouvrirListe(liste, +visee.dataset.i); } visee = null; });
    f.addEventListener('pointercancel', () => { drag = false; visee = null; });
    f.addEventListener('keydown', (e) => { const d = { ArrowLeft: 120, ArrowRight: -120 }[e.key]; if (d) { e.preventDefault(); x += d; pose(); conteneur.classList.add('vu'); } });
    f.addEventListener('click', (e) => { if (e.detail === 0) { const b = e.target.closest('.tab-tuile'); if (b) ouvrirListe(liste, +b.dataset.i); } });
    (function elan() { if (!drag && Math.abs(vx) > .1) { x += vx; vx *= .92; pose(); } requestAnimationFrame(elan); })();
    addEventListener('resize', ajuste);
    p.querySelectorAll('img').forEach((im) => im.addEventListener('load', ajuste));
    ajuste();
  }

  // Beaucoup de tableaux : un bloc de tuiles mélangées, répété 3 × 3 autour de la zone visible (mur sans fin).
  function mur(conteneur, liste) {
    const n = liste.length;
    if (n < SEUIL) return rangee(conteneur, liste);
    const COLS = Math.max(3, Math.min(6, Math.ceil(Math.sqrt(n * 1.6))));
    const ROWS = Math.ceil(n / COLS);
    const grand = matchMedia('(min-width: 1024px)').matches;   // tuiles plus grandes sur ordinateur (desktop.css)
    const W = grand ? 182 : 144, H = grand ? 148 : 118;
    const BW = COLS * W, BH = ROWS * H + 34;
    let html = '';
    // Bloc complet et mélangé (toujours le même mélange) : pas de trou, et pas deux fois le même tableau côte à côte
    const ordre = liste.map((_, i) => i);
    for (let i = n - 1, g = 7; i > 0; i--) { g = (g * 9301 + 49297) % 233280; const j = Math.floor((g / 233280) * (i + 1)); [ordre[i], ordre[j]] = [ordre[j], ordre[i]]; }
    const bloc = Array.from({ length: COLS * ROWS }, (_, k) => ordre[k % n]);
    for (let by = -1; by <= 1; by++) for (let bx = -1; bx <= 1; bx++) bloc.forEach((i, k) => {
      const x = liste[i];
      const c = k % COLS, r = Math.floor(k / COLS);
      const rot = ((k * 37) % 7) - 3;
      html += tuile(x, i, `tabindex="${bx || by ? -1 : 0}"`, `left:${bx * BW + c * W}px;top:${by * BH + r * H + (c % 2) * 34}px;--r:${rot}deg`, !!(bx || by));
    });
    conteneur.innerHTML = `<div class="tab-fenetre"><div class="tab-plan">${html}</div></div>
      <div class="tab-astuces" aria-hidden="true">
        <span class="tab-fl h"><svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6"/></svg></span>
        <span class="tab-fl b"><svg viewBox="0 0 24 24"><path d="M6 10l6 6 6-6"/></svg></span>
        <span class="tab-fl g"><svg viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg></span>
        <span class="tab-fl d"><svg viewBox="0 0 24 24"><path d="M10 6l6 6-6 6"/></svg></span>
        <span class="tab-doigt"></span>
      </div>`;
    const f = conteneur.querySelector('.tab-fenetre'), p = conteneur.querySelector('.tab-plan');
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let x = -40, y = -20, vx = 0, vy = 0, drag = false, px = 0, py = 0, chemin = 0, visee = null;
    const pose = () => {
      x = ((x % BW) + BW) % BW - BW; y = ((y % BH) + BH) % BH - BH;
      p.style.transform = `translate(${x + BW}px, ${y + BH - BH / 2}px)`;
    };
    const ouvrir = (i) => ouvrirListe(liste, i);
    f.addEventListener('pointerdown', (e) => {
      drag = true; px = e.clientX; py = e.clientY; vx = vy = 0; chemin = 0;
      visee = e.target.closest('.tab-tuile'); f.setPointerCapture(e.pointerId);
    });
    f.addEventListener('pointermove', (e) => {
      if (!drag) return;
      vx = e.clientX - px; vy = e.clientY - py; chemin += Math.abs(vx) + Math.abs(vy);
      x += vx; y += vy; px = e.clientX; py = e.clientY; pose();
      if (chemin > 10) conteneur.classList.add('vu');
    });
    const lacher = () => { drag = false; if (chemin < 8 && visee) { vx = vy = 0; ouvrir(+visee.dataset.i); } visee = null; };
    f.addEventListener('pointerup', lacher);
    f.addEventListener('pointercancel', () => { drag = false; visee = null; });
    // Clavier : Entrée sur une tuile l'ouvre ; flèches déplacent le mur
    f.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
      if (d) { e.preventDefault(); x += d[0]; y += d[1]; pose(); conteneur.classList.add('vu'); }
    });
    f.addEventListener('click', (e) => { if (e.detail === 0) { const b = e.target.closest('.tab-tuile'); if (b) ouvrir(+b.dataset.i); } });
    // Élan après le geste, sinon le mur dérive doucement (sauf si l'appareil demande moins d'animations)
    let visible = true;
    if ('IntersectionObserver' in window) new IntersectionObserver((en) => { visible = en[en.length - 1].isIntersecting; }).observe(f);
    (function boucle() {
      if (visible && !drag) {
        if (Math.abs(vx) > .1 || Math.abs(vy) > .1) { x += vx; y += vy; vx *= .93; vy *= .93; pose(); }
        else if (!calme) { x -= .25; pose(); }
      }
      requestAnimationFrame(boucle);
    })();
    pose();
  }

  // « Venez laisser votre mot » : choisir son appli pour venir au bar
  function venir() {
    let fond = document.getElementById('venir');
    if (!fond) {
      const q = encodeURIComponent('16 Petite rue Franche 71000 Mâcon France');
      fond = document.createElement('div');
      fond.className = 'venir-fond'; fond.id = 'venir'; fond.hidden = true;
      fond.innerHTML = `<div class="venir" role="dialog" aria-modal="true" aria-labelledby="venir-t">
        <h3 id="venir-t">${esc(t('Venez écrire sur le tableau !'))}</h3>
        <p>Le Perroquet · ${esc(ADRESSE)}</p>
        <a href="https://www.google.com/maps/dir/?api=1&destination=${q}" target="_blank" rel="noopener"><span class="ico" style="background:#fff">📍</span>Google Maps</a>
        <a href="https://waze.com/ul?q=${q}&navigate=yes" target="_blank" rel="noopener"><span class="ico" style="background:#33ccff">🚗</span>Waze</a>
        <a href="https://maps.apple.com/?daddr=${q}" target="_blank" rel="noopener"><span class="ico" style="background:#e9e9ee">🧭</span>${esc(t('Plans (iPhone)'))}</a>
        <button type="button" data-copier><span class="ico" style="background:#3a2618">📋</span><span>${esc(t("Copier l'adresse"))}</span></button>
        <button type="button" class="venir-annuler" data-fermer>${esc(t('Annuler'))}</button></div>`;
      document.body.append(fond);
      const fermer = () => { fond.hidden = true; document.documentElement.style.overflow = ''; };
      fond.addEventListener('click', (e) => {
        if (e.target === fond || e.target.closest('[data-fermer]')) fermer();
        const c = e.target.closest('[data-copier]');
        if (c) { try { navigator.clipboard.writeText(ADRESSE); } catch (err) { /* sans presse-papiers */ } c.lastElementChild.textContent = t('Adresse copiée ✓'); }
      });
      addEventListener('keydown', (e) => { if (e.key === 'Escape' && !fond.hidden) fermer(); });
    }
    fond.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    fond.querySelector('a').focus();
  }

  function afficher(section, infos) {
    const liste = lire(infos);
    if (!section || !liste.length) return false;
    mur(section.querySelector('#tab-mur'), liste);
    // Légende de l'aide : en rangée on ne glisse que de gauche à droite
    if (liste.length < SEUIL) section.querySelector('.tab-aide .glisse svg').innerHTML = '<path d="M3 12h18M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>';
    section.querySelector('#tab-venir').addEventListener('click', venir);
    section.hidden = false;
    return true;
  }

  return { lire, afficher, dateCourte, venir };
})();
