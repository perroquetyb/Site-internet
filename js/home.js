// Accueil : infos pratiques chargées depuis la base (horaires, message, contact, à la une, agenda).
(async () => {
  const $ = (id) => document.getElementById(id);
  const { t, lang } = I18N;
  I18N.apply();

  // Numéro français → format international (+33…) ; renvoie '' si vide.
  const intl = (n) => {
    let d = String(n || '').replace(/[^\d+]/g, '');
    if (!d) return '';
    if (d.startsWith('00')) d = '+' + d.slice(2);
    if (d.startsWith('0')) d = '+33' + d.slice(1);
    if (!d.startsWith('+')) d = '+' + d;
    return d;
  };

  let infos = {}, events = [], cocktails = [], resv = [];
  try {
    [infos, events, resv] = await Promise.all([Api.infos(), Api.evenements(), Api.creneauxReserves().catch(() => [])]);
    if (infos.cocktail_moment) cocktails = await Api.cocktails();
  } catch (e) {
    console.error(e);
  }

  // Ouvert / fermé
  const st = I18N.status(infos.horaires, resv);
  if (st) { $('open').textContent = st.text; $('open').classList.toggle('on', st.open); $('open').classList.toggle('prive', !!st.prive); $('open').hidden = false; }

  // Message spécial
  const message = (lang === 'en' && infos.message_en) || infos.message;
  if (message) { $('message').textContent = message; $('message').hidden = false; }

  // Happy hour
  const happy = (lang === 'en' && infos.happy_hour_en) || infos.happy_hour;
  if (happy) { $('happy').textContent = happy; $('happy').hidden = false; }

  // Cocktail du moment
  const c = cocktails.find((x) => x.id === infos.cocktail_moment && x.dispo);
  if (c) {
    const m = $('moment');
    m.href = 'boissons.html#c-' + encodeURIComponent(c.id);
    m.innerHTML = (c.photo_url ? `<img src="${esc(c.photo_url)}" alt="">` : '<span class="noimg" aria-hidden="true"></span>')
      + `<span><span class="k">${esc(t('Cocktail du moment'))}</span><span class="n" style="display:block">${esc(c.nom)}</span>`
      + (c.prix != null ? `<span class="p" style="display:block">${formatPrix(c.prix)}</span>` : '') + '</span>';
    m.hidden = false;
  }

  // Appeler / réserver
  const tel = intl(infos.telephone), wa = intl(infos.whatsapp);
  if (tel) { $('call').href = 'tel:' + tel; $('call').hidden = false; }
  if (wa) {
    $('book').href = `https://wa.me/${wa.slice(1)}?text=${encodeURIComponent(t('Bonjour, je voudrais réserver une table au Perroquet.'))}`;
    $('book').hidden = false;
  } else if (tel) {
    $('book').href = 'tel:' + tel; $('book').removeAttribute('target'); $('book').hidden = false;
  }
  if (tel || wa) $('contact').hidden = false;
  if (!tel && wa) $('contact').style.gridTemplateColumns = '1fr';

  // Horaires
  if (st) {
    $('hours').innerHTML = I18N.lines(infos.horaires, resv)
      .map((l) => `<tr${l.today ? ' class="today"' : ''}><td>${esc(l.label)}</td><td${l.prive ? ' class="prive"' : ''}>${esc(l.value)}</td></tr>`).join('');
    $('horaires').hidden = false;
  }

  // Affiches (chacune masquée après sa date de fin ; on les fait défiler du doigt)
  let affs = [];
  try { affs = JSON.parse(infos.affiches || '[]') || []; } catch (e) { affs = []; }
  if (!affs.length && infos.affiche) affs = [{ url: infos.affiche, fin: infos.affiche_fin || '' }];
  affs = affs.filter((a) => a.url && (!a.fin || a.fin >= Api.today()));
  if (affs.length) {
    const alt = lang === 'en' ? 'Le Perroquet event poster' : 'Affiche des soirées du Perroquet';
    $('aff-track').innerHTML = affs.map((a, k) => `<a class="affiche" href="${esc(a.url)}" target="_blank" rel="noopener">
      <img src="${esc(a.url)}" alt="${alt} ${affs.length > 1 ? k + 1 : ''}"${k ? ' loading="lazy"' : ''}></a>`).join('');
    if (affs.length > 1) {
      $('aff-dots').innerHTML = affs.map((_, k) => `<span${k ? '' : ' class="on"'}></span>`).join('');
      const track = $('aff-track');
      track.addEventListener('scroll', () => {
        const k = Math.round(track.scrollLeft / track.clientWidth);
        $('aff-dots').querySelectorAll('span').forEach((d, j) => d.classList.toggle('on', j === k));
      }, { passive: true });
    }
    $('affiches').hidden = false;
    $('agenda').hidden = false;
  }

  // Photos d'ambiance
  // Ambiance : billets de musique + 3 polaroïds (cadres vides → photos d'ambiance)
  try {
    const st = JSON.parse(infos.styles_musique || 'null');
    if (Array.isArray(st) && st.length) {
      $('billets').innerHTML = st.map((s, k) => `<span class="billet" style="--r:${['-3deg', '2deg', '-1deg', '3deg', '-2deg', '1deg'][k % 6]}">${esc(I18N.t(s))}</span>`).join('');
    }
  } catch (e) { /* billets par défaut */ }
  const galerie = Galerie.lire(infos);
  let pols = [];
  try { pols = (JSON.parse(infos.polaroids || '[]') || []).filter((p) => p && p.url); } catch (e) { pols = []; }
  for (const g of galerie) { if (pols.length >= 3) break; if (!pols.some((p) => p.url === g.url)) pols.push(g); }
  if (pols.length) {
    const leg = (p) => (I18N.lang === 'en' && p.legende_en) || p.legende || '';
    const vues = galerie.slice();
    pols.forEach((p) => { if (!vues.some((g) => g.url === p.url)) vues.push(p); });
    $('polas').className = 'polas anim n' + pols.length;
    $('polas').innerHTML = pols.slice(0, 3).map((p, k) => `<button type="button" class="pola" data-k="${vues.findIndex((g) => g.url === p.url)}" aria-label="${esc(leg(p) || I18N.t('Voir les photos'))}">
        <span class="scotch" aria-hidden="true"></span><img src="${esc(p.url)}" alt="${esc(leg(p))}" loading="lazy" decoding="async"><span class="pola-leg">${esc(leg(p))}</span></button>`).join('');
    $('polas').addEventListener('click', (e) => { const b = e.target.closest('.pola'); if (b) Galerie.ouvrir(vues, Math.max(0, +b.dataset.k)); });
    $('polas').hidden = false;
    // Animation d'arrivée quand les polaroïds apparaissent à l'écran
    if ('IntersectionObserver' in window) {
      // Rejouée à chaque fois que les polaroïds reviennent à l'écran (en descendant comme en remontant).
      new IntersectionObserver((e) => { $('polas').classList.toggle('vu', e[e.length - 1].isIntersecting); },
        { threshold: 0, rootMargin: '0px 0px 12% 0px' }).observe($('polas'));
    } else $('polas').classList.add('vu');
  }

  // Avis Google
  if (window.Avis && Avis.afficher($('avis'), infos)) $('bloc-avis').hidden = false;

  // Agenda
  if (events.length) {
    Agenda.afficher($('events'), events.slice(0, 6));
    $('agenda').hidden = false;

    // Données Google des soirées (affichables dans les résultats de recherche « événements »).
    try {
      const SITE = 'https://leperroquet-macon.fr/';
      // Décalage horaire de Paris à cette date (+01:00 l'hiver, +02:00 l'été).
      const offset = (iso, hhmm) => {
        const [y, mo, da] = iso.split('-').map(Number), [hh, mm] = hhmm.split(':').map(Number);
        const part = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Paris', timeZoneName: 'longOffset' })
          .formatToParts(new Date(Date.UTC(y, mo - 1, da, hh - 1, mm))).find((x) => x.type === 'timeZoneName');
        const m = /GMT([+-]\d{2}):?(\d{2})?/.exec(part ? part.value : '');
        return m ? `${m[1]}:${m[2] || '00'}` : '+01:00';
      };
      const image = (affs[0] && affs[0].url) || SITE + 'img/og.png';
      const place = { '@type': 'Place', name: 'Le Perroquet', address: { '@type': 'PostalAddress', streetAddress: '16 Petite Rue Franche',
        postalCode: '71000', addressLocality: 'Mâcon', addressCountry: 'FR' } };
      const graph = events.map((e) => {
        const heure = /^\d{2}:\d{2}$/.test(e.heure || '') ? e.heure : '';
        return {
          '@type': 'Event',
          name: e.titre,
          startDate: heure ? `${e.jour}T${heure}:00${offset(e.jour, heure)}` : e.jour,
          ...(e.description ? { description: e.description } : {}),
          eventStatus: 'https://schema.org/EventScheduled',
          eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
          location: place,
          image: [image],
          url: `${SITE}#soiree-${e.jour}`,
          organizer: { '@type': 'Organization', name: 'Le Perroquet', url: SITE }
        };
      });
      const sc = document.createElement('script');
      sc.type = 'application/ld+json';
      sc.id = 'ld-events';
      sc.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
      document.head.appendChild(sc);
    } catch (err) { /* données Google facultatives */ }
  }

  // Données Google : horaires et téléphone ajoutés à la fiche du bar.
  try {
    const ld = JSON.parse($('ld').textContent);
    const h = I18N.parse(infos.horaires);
    const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const spec = Object.entries(h).filter(([, x]) => x[2] !== 'prive').map(([d, [o, c2]]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: DAY[d], opens: o, closes: c2 }));
    if (spec.length) ld.openingHoursSpecification = spec;
    if (tel) ld.telephone = tel;
    if (spec.length || tel) $('ld').textContent = JSON.stringify(ld);
  } catch (e) { /* données Google facultatives */ }
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
