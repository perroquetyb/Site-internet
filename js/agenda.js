// Liste des soirées avec boutons « Ajouter à mon agenda » et « Partager ».
// Utilisée par l'accueil et la page « Soirées & cours de danse ».
window.Agenda = (() => {
  const { t, lang } = window.I18N;
  // options.compact : sans la description (programme d'un soir, page Soirées).
  function afficher(conteneur, events, { compact = false } = {}) {
    if (!conteneur || !events.length) return false;
    conteneur._events = events;
    const loc = lang === 'en' ? 'en-GB' : 'fr-FR';
    conteneur.innerHTML = events.map((e) => {
      const d = new Date(e.jour + 'T12:00:00');
      const wd = d.toLocaleDateString(loc, { weekday: 'long' });
      const mon = d.toLocaleDateString(loc, { month: 'short' }).replace('.', '');
      // La description peut finir par une ligne « 🎵 sons de la soirée » : affichée à part, en pastilles.
      const desc = String((lang === 'en' && e.description_en) || e.description || '');
      const k = desc.search(/\n\s*🎵/);
      const texte = k >= 0 ? desc.slice(0, k).trim() : desc.trim();
      const sons = k >= 0 ? desc.slice(k).replace(/^\s*🎵\s*/, '').trim() : '';
      const pastilles = sons ? `<div class="ev-sons" aria-label="${esc(t('Sons de la soirée'))}">${sons.split(/\s*[•·,|]\s*/).filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : '';
      return `<div class="event" id="soiree-${esc(e.jour)}"><div class="date"><b>${d.getDate()}</b><span>${esc(mon)}</span></div>
        <div><div class="t">${esc((lang === 'en' && e.titre_en) || e.titre)}</div><div class="m">${esc(wd)}${e.heure ? ' · ' + esc(lang === 'en' ? e.heure : e.heure.replace(':', 'h')) : ''}</div>
        ${texte && !compact ? `<div class="d">${esc(texte)}</div>` : ''}${pastilles}
        <div class="ev-actions"><button type="button" class="ev-btn" data-cal="${esc(e.id)}">📅 ${esc(t('Ajouter à mon agenda'))}</button><button type="button" class="ev-btn" data-share="${esc(e.id)}">↗ ${esc(t('Partager'))}</button></div>
        </div></div>`;
    }).join('');

    // « Ajouter à mon agenda » (Google Agenda ou agenda du téléphone) et « Partager ».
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
        debut, fin, lien: `https://leperroquet-macon.fr/#soiree-${e.jour}`, lieu: 'Le Perroquet, 16 Petite Rue Franche, 71000 Mâcon' };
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
      conteneur.querySelectorAll('.ev-menu').forEach((m) => m.remove());
      if (same) return;
      const m = document.createElement('div');
      m.className = 'ev-menu';
      m.dataset.kind = html.kind;
      m.innerHTML = html.content;
      host.appendChild(m);
    };
    // Un seul écouteur par conteneur, même si la liste est réaffichée (agenda de l'accueil, page Soirées).
    if (conteneur._agendaEcoute) return true;
    conteneur._agendaEcoute = true;
    conteneur.addEventListener('click', async (ev) => {
      const events = conteneur._events || [];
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

    return true;
  }
  return { afficher };
})();
