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
  if (Galerie.afficher($('galerie'), Galerie.lire(infos))) $('galerie').hidden = false;

  // Agenda
  if (events.length) {
    const loc = lang === 'en' ? 'en-GB' : 'fr-FR';
    $('events').innerHTML = events.slice(0, 6).map((e) => {
      const d = new Date(e.jour + 'T12:00:00');
      const wd = d.toLocaleDateString(loc, { weekday: 'long' });
      const mon = d.toLocaleDateString(loc, { month: 'short' }).replace('.', '');
      return `<div class="event" id="soiree-${esc(e.jour)}"><div class="date"><b>${d.getDate()}</b><span>${esc(mon)}</span></div>
        <div><div class="t">${esc((lang === 'en' && e.titre_en) || e.titre)}</div><div class="m">${esc(wd)}${e.heure ? ' · ' + esc(lang === 'en' ? e.heure : e.heure.replace(':', 'h')) : ''}</div>
        ${e.description ? `<div class="d">${esc((lang === 'en' && e.description_en) || e.description)}</div>` : ''}
        <div class="ev-actions"><button type="button" class="ev-btn" data-cal="${esc(e.id)}">📅 ${esc(t('Ajouter à mon agenda'))}</button><button type="button" class="ev-btn" data-share="${esc(e.id)}">↗ ${esc(t('Partager'))}</button></div>
        </div></div>`;
    }).join('');
    $('agenda').hidden = false;

    // « Ajouter à mon agenda » (Google Agenda ou agenda du téléphone) et « Partager ».
    const SITE_URL = 'https://leperroquet-macon.fr/';
    const decalage = (iso, hhmm) => {
      const [y, mo, da] = iso.split('-').map(Number), [hh, mm] = hhmm.split(':').map(Number);
      const part = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Paris', timeZoneName: 'longOffset' })
        .formatToParts(new Date(Date.UTC(y, mo - 1, da, hh - 1, mm))).find((x) => x.type === 'timeZoneName');
      const m = /GMT([+-]\d{2}):?(\d{2})?/.exec(part ? part.value : '');
      return m ? `${m[1]}:${m[2] || '00'}` : '+01:00';
    };
    const utc = (dt) => dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const infosSoiree = (e) => {
      const heure = /^\d{2}:\d{2}$/.test(e.heure || '') ? e.heure : '20:00';
      const debut = new Date(`${e.jour}T${heure}:00${decalage(e.jour, heure)}`);
      const fin = new Date(debut.getTime() + 4 * 3600 * 1000);
      return { titre: (lang === 'en' && e.titre_en) || e.titre, desc: (lang === 'en' && e.description_en) || e.description || '',
        debut, fin, lien: `${SITE_URL}#soiree-${e.jour}`, lieu: 'Le Perroquet, 16 Petite Rue Franche, 71000 Mâcon' };
    };
    const icsTxt = (v) => String(v).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
    const googleUrl = (s) => {
      const u = new URL('https://calendar.google.com/calendar/render');
      u.searchParams.set('action', 'TEMPLATE');
      u.searchParams.set('text', s.titre);
      u.searchParams.set('dates', `${utc(s.debut)}/${utc(s.fin)}`);
      u.searchParams.set('details', `${s.desc}\n${s.lien}`.trim());
      u.searchParams.set('location', s.lieu);
      return u.toString();
    };
    const telechargerIcs = (e, s) => {
      const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Le Perroquet//Agenda//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
        'BEGIN:VEVENT', `UID:${e.id}@leperroquet-macon.fr`, `DTSTAMP:${utc(new Date())}`, `DTSTART:${utc(s.debut)}`, `DTEND:${utc(s.fin)}`,
        `SUMMARY:${icsTxt(s.titre)}`, `DESCRIPTION:${icsTxt(`${s.desc}\n${s.lien}`.trim())}`, `LOCATION:${icsTxt(s.lieu)}`, `URL:${s.lien}`,
        'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
      a.download = `perroquet-${e.jour}.ics`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    };
    // Petit menu sous les boutons : mêmes choix pour tous les téléphones (Android, iPhone…) et ordinateurs.
    const menu = (host, html) => {
      const old = host.querySelector('.ev-menu');
      const same = old && old.dataset.kind === html.kind;
      $('events').querySelectorAll('.ev-menu').forEach((m) => m.remove());
      if (same) return;
      const m = document.createElement('div');
      m.className = 'ev-menu';
      m.dataset.kind = html.kind;
      m.innerHTML = html.content;
      host.appendChild(m);
    };
    $('events').addEventListener('click', async (ev) => {
      const bc = ev.target.closest('[data-cal]'), bs = ev.target.closest('[data-share]'), ics = ev.target.closest('[data-ics]'), cp = ev.target.closest('[data-copy]');
      const id = (bc && bc.dataset.cal) || (bs && bs.dataset.share) || (ics && ics.dataset.ics) || (cp && cp.dataset.copy);
      const e = id && events.find((x) => x.id === id);
      if (!e) return;
      const s = infosSoiree(e);
      const host = (ev.target.closest('.ev-actions') || ev.target.closest('.ev-menu')).parentElement;
      if (ics) { telechargerIcs(e, s); return; }
      const quand = s.debut.toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' });
      const texte = `${s.titre} – ${quand}, Le Perroquet (Mâcon)`;
      if (cp) {
        try { await navigator.clipboard.writeText(`${texte} ${s.lien}`); cp.textContent = '✓ ' + t('Lien copié'); }
        catch (err) { window.prompt(t('Copiez ce lien :'), s.lien); }
        return;
      }
      if (bc) {
        menu(host, { kind: 'cal', content: `<a class="ev-btn" href="${esc(googleUrl(s))}" target="_blank" rel="noopener">Google Agenda</a>
          <button type="button" class="ev-btn" data-ics="${esc(e.id)}">${esc(t('Agenda du téléphone (Apple, Samsung, Outlook…)'))}</button>` });
        return;
      }
      // Partage natif du téléphone quand il existe, sinon choix WhatsApp / Facebook / copier le lien.
      if (navigator.share) {
        try { await navigator.share({ title: s.titre, text: texte, url: s.lien }); return; }
        catch (err) { if (err && err.name === 'AbortError') return; }
      }
      menu(host, { kind: 'share', content: `<a class="ev-btn" href="https://wa.me/?text=${encodeURIComponent(texte + ' ' + s.lien)}" target="_blank" rel="noopener">WhatsApp</a>
        <a class="ev-btn" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(s.lien)}" target="_blank" rel="noopener">Facebook</a>
        <button type="button" class="ev-btn" data-copy="${esc(e.id)}">${esc(t('Copier le lien'))}</button>` });
    });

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
