// Agenda « futuriste » de l'accueil : calendrier du mois avec les soirées (une couleur par soirée récurrente),
// les privatisations confirmées (rouge) et les jours libres « sur réservation privée » (vert).
// Toucher un jour affiche sa soirée (avec « Ajouter à mon agenda »), ou son état de réservation.
window.AgendaFutur = (() => {
  const { t, lang } = window.I18N;
  const loc = lang === 'en' ? 'en-GB' : 'fr-FR';
  // Couleurs des soirées récurrentes (le rouge et le vert sont réservés aux privatisations).
  const COULEURS = ['#e8c47e', '#c39bff', '#5fd3e8', '#ff9f6b', '#f2e4cc'];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const serieDe = (e) => {
    const titre = (lang === 'en' && e.titre_en) || e.titre || '';
    const i = titre.indexOf(' · ');
    return i > 0 ? { serie: titre.slice(0, i), theme: titre.slice(i + 3) } : { serie: titre, theme: '' };
  };
  const fmtH = (h) => (lang === 'en' ? h : String(h || '').replace(':', 'h'));

  // conteneur : élément qui reçoit le calendrier ; detail : élément où s'affiche la soirée choisie.
  function afficher(conteneur, detail, { events = [], resv = [], horaires = '' } = {}) {
    if (!conteneur) return false;
    const auj = Api.today();
    const h = I18N.parse(horaires);
    const series = [];
    events.forEach((e) => { const s = serieDe(e).serie; if (s && !series.includes(s)) series.push(s); });
    const couleur = (e) => COULEURS[series.indexOf(serieDe(e).serie) % COULEURS.length];
    const reserve = (j) => resv.find((r) => r.jour === j);
    const prive = (j) => { const x = h[String(new Date(j + 'T12:00:00Z').getUTCDay())]; return x && x[2] === 'prive' ? x : null; };

    // Mois affichables : du mois en cours jusqu'au dernier mois qui a une soirée ou une réservation (au moins 3 mois).
    const d0 = new Date(auj + 'T12:00:00');
    const premier = new Date(d0.getFullYear(), d0.getMonth(), 1);
    let dernier = new Date(d0.getFullYear(), d0.getMonth() + 2, 1);
    [...events.map((e) => e.jour), ...resv.map((r) => r.jour)].forEach((j) => {
      const x = new Date(j + 'T12:00:00'); const m = new Date(x.getFullYear(), x.getMonth(), 1);
      if (m > dernier) dernier = m;
    });
    const prochain = events.find((e) => e.jour >= auj);
    let mois = prochain ? new Date(new Date(prochain.jour + 'T12:00:00').getFullYear(), new Date(prochain.jour + 'T12:00:00').getMonth(), 1) : premier;
    let choix = null; // rien de choisi au départ : la soirée s’affiche quand on touche un jour

    const jsem = [1, 2, 3, 4, 5, 6, 0].map((k) => new Date(2024, 0, k === 0 ? 7 : k).toLocaleDateString(loc, { weekday: 'short' }).replace('.', '').slice(0, 3).toUpperCase());

    function rendre() {
      const a = mois.getFullYear(), m = mois.getMonth();
      const titre = mois.toLocaleDateString(loc, { month: 'long', year: 'numeric' }).toUpperCase();
      const dec = (new Date(a, m, 1).getDay() + 6) % 7, nb = new Date(a, m + 1, 0).getDate();
      let g = jsem.map((x) => `<div class="fa-js">${x}</div>`).join('') + '<div></div>'.repeat(dec);
      for (let j = 1; j <= nb; j++) {
        const jour = iso(new Date(a, m, j)), passe = jour < auj;
        const evs = events.filter((e) => e.jour === jour);
        const r = reserve(jour), p = !r && !evs.length && prive(jour);
        let cls = 'fa-c', style = '', attr = '', lab = '';
        if (passe) cls += ' passe';
        if (jour === auj) cls += ' auj';
        if (!passe && evs.length) { cls += ' ev'; style = `--c:${couleur(evs[0])}`; attr = ` data-j="${jour}"`; lab = evs.map((e) => serieDe(e).theme || serieDe(e).serie).join(', '); }
        else if (!passe && r) { cls += ' resa'; attr = ` data-j="${jour}"`; lab = t('Établissement réservé'); }
        else if (!passe && p) { cls += ' libre'; attr = ` data-j="${jour}"`; lab = t('Disponible à la réservation'); }
        if (choix === jour) cls += ' sel';
        const plus = !passe && evs.length > 1 ? `<i class="fa-plus">${evs.length}</i>` : '';
        g += attr ? `<button type="button" class="${cls}" style="${style}"${attr} aria-label="${esc(new Date(jour + 'T12:00:00').toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' }))} : ${esc(lab)}"${choix === jour ? ' aria-pressed="true"' : ''}>${j}${plus}</button>`
          : `<div class="${cls}">${j}</div>`;
      }
      const leg = series.map((s, k) => `<span style="--c:${COULEURS[k % COULEURS.length]}"><i></i>${esc(s)}</span>`).join('')
        + `<span class="resa"><i></i>${esc(t('Établissement réservé'))}</span>`
        + `<span class="libre"><i></i>${esc(t('Disponible à la réservation'))}</span>`;
      conteneur.innerHTML = `<div class="fa-cadre"><div class="fa-ecran">
        <div class="fa-tete"><button type="button" class="fa-nav" data-m="-1" aria-label="${esc(t('Mois précédent'))}"${mois <= premier ? ' disabled' : ''}>‹</button>
          <b aria-live="polite">${esc(titre)}</b>
          <button type="button" class="fa-nav" data-m="1" aria-label="${esc(t('Mois suivant'))}"${mois >= dernier ? ' disabled' : ''}>›</button></div>
        <div class="fa-grille">${g}</div>
        <div class="fa-leg">${leg}</div>
      </div></div>`;
      detailRendre();
    }

    function detailRendre() {
      if (!detail) return;
      if (!choix) { const fl = '<svg class="fa-fleche" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5M5 11l7-7 7 7"/></svg>';
      detail.innerHTML = `<p class="fa-vide">${fl}<span>${esc(t('Touchez un jour qui brille pour voir la soirée.'))}</span>${fl}</p>`; return; }
      const evs = events.filter((e) => e.jour === choix);
      const dLong = new Date(choix + 'T12:00:00').toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' });
      if (evs.length) { Agenda.afficher(detail, evs); return; }
      const r = reserve(choix), p = prive(choix);
      if (r) {
        detail.innerHTML = `<div class="fa-etat resa"><b>${esc(t('Établissement réservé'))}</b><span>${esc(dLong)}${r.debut ? ` · ${esc(fmtH(r.debut))} – ${esc(fmtH(r.fin))}` : ''}</span>
          <small>${esc(t('Le bar est privatisé ce jour-là.'))}</small></div>`;
      } else if (p) {
        detail.innerHTML = `<div class="fa-etat libre"><b>${esc(t('Disponible à la réservation'))}</b><span>${esc(dLong)} · ${esc(fmtH(p[0]))} – ${esc(fmtH(p[1]))}</span>
          <a class="btn fa-reserver" href="privatisation.html?jour=${choix}#demande">${esc(t('Réserver ce jour'))}</a></div>`;
      } else detail.innerHTML = '';
    }

    conteneur.addEventListener('click', (e) => {
      const nav = e.target.closest('[data-m]');
      if (nav && !nav.disabled) { mois = new Date(mois.getFullYear(), mois.getMonth() + Number(nav.dataset.m), 1); rendre(); return; }
      const b = e.target.closest('[data-j]');
      if (b) { choix = b.dataset.j; rendre(); }
    });
    // Glisser à gauche / droite sur le calendrier pour changer de mois.
    let x0 = null;
    conteneur.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    conteneur.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) < 60) return;
      const nv = new Date(mois.getFullYear(), mois.getMonth() + (dx < 0 ? 1 : -1), 1);
      if (nv >= premier && nv <= dernier) { mois = nv; rendre(); }
    });
    rendre();
    return true;
  }
  return { afficher };
})();
