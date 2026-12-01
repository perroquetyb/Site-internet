// Page « Soirées & cours de danse » : trois panneaux (jeudi, vendredi, samedi) avec l'affiche en fond.
// Le panneau touché s'élargit ; dessous s'affiche le déroulé, les styles, le programme (avec « Ajouter à mon agenda ») et la réservation.
(async () => {
  const $ = (id) => document.getElementById(id);
  const { t, lang } = I18N;
  const L = (o) => (lang === 'en' ? o.en : o.fr);
  I18N.apply();
  let infos = {}, events = [];
  try { [infos, events] = await Promise.all([Api.infos(), Api.evenements()]); } catch (e) { /* page lisible sans données */ }

  const SOIRS = [
    { j: 4, ancre: 'jeudi', c: '#ff1f3d', ambiance: { fr: 'L’ambiance du jeudi', en: 'Thursday vibes' },
      jour: { fr: 'JEUDI', en: 'THURSDAY' }, nom: { fr: 'Les Jeudis Tropicaux', en: 'Tropical Thursdays' },
      accroche: { fr: 'Cours de danse puis soirée dansante', en: 'Dance class, then a dance party' },
      etapes: [
        [{ fr: '20h30 – 21h30 : l’initiation', en: '8:30–9:30 pm: the beginner class' },
         { fr: 'Un cours pour tous les niveaux, débutants compris, avec {prof}. 5 €.', en: 'A class for all levels, beginners included, with {prof}. €5.' }],
        [{ fr: '21h30 – 1h : la soirée dansante', en: '9:30 pm – 1 am: the dance party' },
         { fr: 'Entrée gratuite : on met en pratique sur la piste, sur les meilleurs sons tropicaux.', en: 'Free entry: put it into practice on the dance floor, to the best tropical sounds.' }],
        [{ fr: 'Toute la soirée : le bar à cocktails', en: 'All evening: the cocktail bar' },
         { fr: 'Cocktails signature et sans alcool pour se rafraîchir entre deux danses.', en: 'Signature and alcohol-free cocktails to cool down between dances.' }],
      ],
      titreStyles: { fr: 'LES DANSES', en: 'THE DANCES' },
      styles: [
        [{ fr: 'Zouk', en: 'Zouk' }, { fr: 'Né aux Antilles : une danse à deux, fluide et sensuelle.', en: 'Born in the French West Indies: a smooth, sensual partner dance.' }],
        [{ fr: 'Bachata dominicaine', en: 'Dominican bachata' }, { fr: 'Venue de République dominicaine : rythmée, joyeuse, avec un jeu de pieds caractéristique.', en: 'From the Dominican Republic: rhythmic and joyful, with its signature footwork.' }],
        [{ fr: 'Kompa', en: 'Kompa' }, { fr: 'La danse d’Haïti : un balancement tranquille, idéal pour débuter.', en: 'Haiti’s dance: a gentle sway, perfect for beginners.' }],
        [{ fr: 'Kizomba', en: 'Kizomba' }, { fr: 'Originaire d’Angola : une danse lente et connectée, tout en douceur.', en: 'From Angola: a slow, connected and gentle dance.' }],
      ] },
    { j: 5, ancre: 'vendredi', c: '#d4a537', ambiance: { fr: 'L’ambiance du vendredi', en: 'Friday vibes' },
      jour: { fr: 'VENDREDI', en: 'FRIDAY' }, nom: { fr: 'Les Vendredis', en: 'Fridays' },
      accroche: { fr: 'Le week-end commence ici', en: 'The weekend starts here' },
      etapes: [
        [{ fr: 'Dès 18h : l’after-work', en: 'From 6 pm: after-work drinks' },
         { fr: 'On décompresse autour d’un cocktail, entre amis ou entre collègues.', en: 'Unwind over a cocktail with friends or colleagues.' }],
        [{ fr: 'La soirée : le DJ prend les platines', en: 'The night: the DJ takes over' },
         { fr: 'Un thème différent chaque vendredi, des sons afro, urbains et R&B, jusqu’à 1h.', en: 'A different theme every Friday, with afro, urban and R&B sounds, until 1 am.' }],
        [{ fr: 'Toute la soirée : le bar à cocktails', en: 'All evening: the cocktail bar' },
         { fr: 'Cocktails signature et sans alcool.', en: 'Signature and alcohol-free cocktails.' }],
      ],
      titreStyles: { fr: 'LES SONS', en: 'THE SOUNDS' },
      styles: ['Afrobeats', 'Amapiano', 'Afro House', 'R&B', 'Hip-hop', 'Rap FR & US', 'Dancehall', 'Soul'] },
    { j: 6, ancre: 'samedi', c: '#1b6b3f', ambiance: { fr: 'L’ambiance du samedi', en: 'Saturday vibes' },
      jour: { fr: 'SAMEDI', en: 'SATURDAY' }, nom: { fr: 'Les Samedis', en: 'Saturdays' },
      accroche: { fr: 'Latino, caribéen et afro', en: 'Latin, Caribbean and afro' },
      etapes: [
        [{ fr: 'Dès 18h : l’apéro', en: 'From 6 pm: drinks' },
         { fr: 'On se retrouve autour des cocktails pour lancer la soirée.', en: 'Meet up over cocktails to get the night started.' }],
        [{ fr: 'La soirée : le DJ fait danser', en: 'The night: the DJ gets you dancing' },
         { fr: 'Un thème différent chaque samedi : latino, caribéen, afro ou années 2000, jusqu’à 1h.', en: 'A different theme every Saturday: Latin, Caribbean, afro or 2000s, until 1 am.' }],
        [{ fr: 'Toute la soirée : le bar à cocktails', en: 'All evening: the cocktail bar' },
         { fr: 'Cocktails signature et sans alcool.', en: 'Signature and alcohol-free cocktails.' }],
      ],
      titreStyles: { fr: 'LES SONS', en: 'THE SOUNDS' },
      styles: ['Reggaeton', 'Dembow', 'Bachata', 'Merengue', 'Dancehall', 'Shatta', 'Soca', 'Kompa', 'R&B 2000'] },
  ];
  // {prof} : le prof enregistré dans l'onglet Infos (ou « notre professeur » si vide).
  const avecProf = (txt) => txt.replace('{prof}', (infos.prof_jeudi_nom || '').trim() || (lang === 'en' ? 'our teacher' : 'notre professeur'));
  const jourDe = (iso) => new Date(iso + 'T12:00:00').getDay();
  // Photos d'ambiance : chacune peut être rattachée à un soir (champ « soir » = 4, 5 ou 6) ou à toutes.
  const galerie = Galerie.lire(infos);

  // Affiches en cours, rattachées à leur soir par le gérant (champ « jour »).
  let affs = [];
  try { affs = JSON.parse(infos.affiches || '[]') || []; } catch (e) { affs = []; }
  affs = affs.filter((a) => a.url && (!a.fin || a.fin >= Api.today()));
  const afficheDe = (s) => affs.find((a) => String(a.jour) === String(s.j));

  // Une date exceptionnelle (ex. Jeudis Tropicaux un mercredi) reste sous le panneau de sa soirée.
  let series = [];
  try { series = JSON.parse(infos.soirees_series || '[]') || []; } catch (e) { series = []; }
  const soirDe = (e) => {
    const t0 = String(e.titre || ''), k = t0.indexOf(' · '), nom = k > 0 ? t0.slice(0, k) : t0;
    const S = series.find((x) => x && x.nom === nom);
    return S && Number.isFinite(Number(S.jour)) ? Number(S.jour) : jourDe(e.jour);
  };
  const JOURS_PANNEAUX = SOIRS.map((s) => s.j);
  const autres = events.filter((e) => !JOURS_PANNEAUX.includes(soirDe(e)));
  if (Agenda.afficher($('autres'), autres)) { $('autres').hidden = false; $('t-autres').hidden = false; }

  // Horaires du soir (onglet Infos), pour la petite ligne du panneau.
  const h = I18N.parse(infos.horaires);
  const fmt = (x) => (lang === 'en' ? x : String(x).replace(/^0/, '').replace(':00', 'h').replace(':', 'h'));
  // Début : l'heure de la prochaine soirée de ce soir-là (ex. 20h30 le jeudi), sinon l'ouverture du bar.
  const heures = (s) => {
    const x = h[String(s.j)] || [], ev = events.find((e) => soirDe(e) === s.j && e.heure);
    const deb = (ev && ev.heure) || x[0];
    return deb && x[1] ? `${fmt(deb)} – ${fmt(x[1])}` : '';
  };

  // Réservation : inscription (jeudi) saisie par le gérant, sinon WhatsApp / téléphone du bar.
  const intl = (n) => {
    let d = String(n || '').replace(/[^\d+]/g, '');
    if (!d) return '';
    if (d.startsWith('00')) d = '+' + d.slice(2);
    if (d.startsWith('0')) d = '+33' + d.slice(1);
    if (!d.startsWith('+')) d = '+' + d;
    return d;
  };
  const insc = String(infos.resa_soirees_url || '').trim();
  // Prof de l'initiation du jeudi (onglet Infos de l'espace gérant).
  const profNom = String(infos.prof_jeudi_nom || '').trim();
  const profPrenom = profNom.split(/\s+/)[0] || '';
  const profWa = intl(infos.prof_jeudi_whatsapp);
  const wa = intl(infos.whatsapp), tel = intl(infos.telephone);
  const reserver = (s) => {
    if (s.j === 4 && /^https:\/\//.test(insc)) return { href: insc, txt: t('Réserver ma place'), ext: true };
    // Jeudi sans lien d'inscription : « Réserver ma place » par WhatsApp chez le prof de l'initiation
    // (onglet Infos), avec la date du prochain jeudi et la mention que la personne vient du site.
    if (s.j === 4 && (profWa || wa)) {
      const proch = events.find((e) => soirDe(e) === 4);
      const quand = proch ? new Date(proch.jour + 'T12:00:00').toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
      const msg = lang === 'en'
        ? `Hello${profWa && profPrenom ? ' ' + profPrenom : ''}, I found the Tropical Thursdays on Le Perroquet's website and I would like to book my spot for the beginner class${quand ? ' on ' + quand : ''}.`
        : `Bonjour${profWa && profPrenom ? ' ' + profPrenom : ''}, j’ai vu les Jeudis Tropicaux sur le site internet du Perroquet et je voudrais réserver ma place pour l’initiation${quand ? ' du ' + quand : ''}.`;
      return { href: `https://wa.me/${(profWa || wa).slice(1)}?text=${encodeURIComponent(msg)}`, txt: t('Réserver ma place'), ext: true };
    }
    if (wa) return { href: `https://wa.me/${wa.slice(1)}?text=${encodeURIComponent(t('Bonjour, je voudrais réserver une table au Perroquet.') + ' (' + L(s.nom) + ')')}`, txt: t('Réserver une table'), ext: true };
    if (tel) return { href: 'tel:' + tel, txt: t('Réserver une table'), ext: false };
    return null;
  };

  $('panneaux').innerHTML = SOIRS.map((s, i) => {
    const a = afficheDe(s), hh = heures(s);
    return `<button type="button" class="pan" id="pan-${s.ancre}" data-i="${i}" aria-expanded="false" aria-controls="soir-detail" style="--c:${s.c}${a ? `;background-image:url('${esc(a.url)}')` : ''}">
      <span class="pan-barre" aria-hidden="true"></span><span class="pan-vertical" aria-hidden="true">${esc(L(s.jour))}</span>
      <span class="pan-contenu"><small>${esc(L(s.jour))}${hh ? ' · ' + esc(hh) : ''}</small><span class="pan-nom">${esc(L(s.nom))}</span><span class="pan-acc">${esc(L(s.accroche))}</span></span>
    </button>`;
  }).join('');

  function ouvrir(i, defiler) {
    const s = SOIRS[i];
    document.querySelectorAll('#panneaux .pan').forEach((p, k) => { p.classList.toggle('ouvert', k === i); p.setAttribute('aria-expanded', String(k === i)); });
    const evs = events.filter((e) => soirDe(e) === s.j);
    const r = reserver(s), a = afficheDe(s);
    const d = $('soir-detail');
    d.style.setProperty('--c', s.c);
    d.innerHTML = `<h2 class="soir-titre">${esc(L(s.nom))}</h2>
      <h3>${esc(t('COMMENT ÇA SE PASSE ?'))}</h3>
      <ol class="sd-etapes">${s.etapes.map(([b, x]) => `<li><b>${esc(L(b))}</b><span>${esc(avecProf(L(x)))}</span></li>`).join('')}</ol>
      <h3>${esc(L(s.titreStyles))}</h3>
      ${typeof s.styles[0] === 'string' ? `<div class="soir-styles">${s.styles.map((x) => `<span>${esc(x)}</span>`).join('')}</div>`
        : `<ul class="priv-occ">${s.styles.map(([b, x]) => `<li><b>${esc(L(b))}</b><span>${esc(L(x))}</span></li>`).join('')}</ul>`}
      <h3>${esc(t('AU PROGRAMME'))}</h3>
      <div class="events compact" id="soir-events"></div>
      ${evs.length ? '' : `<p class="priv-intro">${esc(t('Le prochain programme arrive bientôt : suivez-nous sur Instagram @perroquet.by.'))}</p>`}
      ${a ? `<a class="soir-affiche" href="${esc(a.url)}" target="_blank" rel="noopener">🔍 ${esc(t('Voir l’affiche'))}</a>` : ''}
      ${r ? `<a class="btn gold soir-cta" href="${esc(r.href)}"${r.ext ? ' target="_blank" rel="noopener"' : ''}>${esc(r.txt)}</a>` : ''}`;
    if (evs.length) Agenda.afficher($('soir-events'), evs, { compact: true });
    // Photos d'ambiance du soir : d'abord celles de ce soir, puis celles « toutes les soirées ».
    const photos = [...galerie.filter((g) => String(g.soir || '') === String(s.j)), ...galerie.filter((g) => !g.soir)];
    stories(s, photos);
    if (history.replaceState) history.replaceState(null, '', '#' + s.ancre);
    if (defiler) d.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  // Carte « L'ambiance du soir » façon stories : photo plein cadre qui zoome, barres de progression, fondu.
  let stTimer = null, stIndex = 0, stListe = [];
  const DUREE = 5000;
  const legendeDe = (g) => (lang === 'en' && g.legende_en) || g.legende || '';
  function stories(s, liste) {
    clearTimeout(stTimer);
    const box = $('galerie');
    stListe = liste;
    if (!liste.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.className = 'story-carte';
    box.style.setProperty('--c', s.c);
    box.innerHTML = `<h3 class="story-titre">${esc(L(s.ambiance))}<small>${esc(L(s.nom))}</small></h3>
      <div class="story" role="region" aria-roledescription="carrousel" aria-label="${esc(L(s.ambiance))}">
        ${liste.map((g, k) => `<img src="${esc(g.url)}" alt="${esc(legendeDe(g) || t('Ambiance au Perroquet'))}" ${k ? 'loading="lazy"' : ''} decoding="async">`).join('')}
        ${liste.length > 1 ? `<div class="story-barres" aria-hidden="true">${liste.map(() => '<span><i></i></span>').join('')}</div>` : ''}
        <div class="story-tete"><b aria-hidden="true">P</b>Le Perroquet · ${esc(L(s.jour).toLowerCase())}</div>
        <div class="story-bas"><span class="story-leg"></span><small>${esc(L(s.accroche))}</small></div>
        ${liste.length > 1 ? `<button type="button" class="story-nav prec" aria-label="${esc(t('Photo précédente'))}"></button><button type="button" class="story-nav suiv" aria-label="${esc(t('Photo suivante'))}"></button>` : ''}
        <button type="button" class="story-loupe" aria-label="${esc(t('Agrandir la photo'))}">⤢</button>
      </div>`;
    montrer(0);
  }
  function montrer(n) {
    clearTimeout(stTimer);
    const box = $('galerie');
    if (!stListe.length || !box.querySelector('.story')) return;
    stIndex = (n + stListe.length) % stListe.length;
    box.querySelectorAll('.story img').forEach((im, k) => { im.classList.remove('on'); if (k === stIndex) { void im.offsetWidth; im.classList.add('on'); } });
    box.querySelectorAll('.story-barres span').forEach((b, k) => {
      b.className = k < stIndex ? 'fait' : k === stIndex ? 'cours' : '';
      const i = b.firstElementChild; i.style.animation = 'none'; void i.offsetWidth; i.style.animation = '';
    });
    box.querySelector('.story-leg').textContent = legendeDe(stListe[stIndex]);
    const calme = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (stListe.length > 1 && !calme) stTimer = setTimeout(() => montrer(stIndex + 1), DUREE);
  }
  $('galerie').addEventListener('click', (e) => {
    if (e.target.closest('.story-loupe')) { clearTimeout(stTimer); Galerie.ouvrir(stListe, stIndex); return; }
    if (e.target.closest('.story-nav.suiv')) montrer(stIndex + 1);
    else if (e.target.closest('.story-nav.prec')) montrer(stIndex - 1);
  });
  // Pause quand l'onglet est caché, reprise au retour.
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(stTimer); else montrer(stIndex); });

  $('panneaux').addEventListener('click', (e) => {
    const p = e.target.closest('.pan');
    if (p) ouvrir(+p.dataset.i, false);
  });

  // Ouverture : soir demandé dans l'adresse (#jeudi, #vendredi, #samedi), sinon celui de la prochaine soirée.
  const demande = SOIRS.findIndex((s) => '#' + s.ancre === location.hash);
  const proch = events.find((e) => JOURS_PANNEAUX.includes(soirDe(e)));
  const prochain = proch ? SOIRS.findIndex((s) => s.j === soirDe(proch)) : -1;
  ouvrir(demande >= 0 ? demande : prochain >= 0 ? prochain : 0, demande >= 0);

})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
