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
  if (infos.message) { $('message').textContent = infos.message; $('message').hidden = false; }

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

  // Agenda
  if (events.length) {
    const loc = lang === 'en' ? 'en-GB' : 'fr-FR';
    $('events').innerHTML = events.slice(0, 6).map((e) => {
      const d = new Date(e.jour + 'T12:00:00');
      const wd = d.toLocaleDateString(loc, { weekday: 'long' });
      const mon = d.toLocaleDateString(loc, { month: 'short' }).replace('.', '');
      return `<div class="event"><div class="date"><b>${d.getDate()}</b><span>${esc(mon)}</span></div>
        <div><div class="t">${esc(e.titre)}</div><div class="m">${esc(wd)}${e.heure ? ' · ' + esc(lang === 'en' ? e.heure : e.heure.replace(':', 'h')) : ''}</div>
        ${e.description ? `<div class="d">${esc(e.description)}</div>` : ''}</div></div>`;
    }).join('');
    $('agenda').hidden = false;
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
