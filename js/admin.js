(() => {
  const $ = (id) => document.getElementById(id);
  const TRASH = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
  const CAMERA = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';

  const state = {
    produits: [], cocktails: [],
    delP: [], delC: [],
    cat: 'bieres', dirty: false, photoFor: null
  };

  // ---------- Prix ----------
  const toInput = (v) => (v === null || v === undefined) ? '' : Number(v).toFixed(2).replace('.', ',');
  function parsePrix(s) {
    s = String(s).trim().replace(/\s|€/g, '').replace(',', '.');
    if (s === '') return null;
    const n = Number(s);
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : NaN;
  }

  function setDirty(v = true) {
    state.dirty = v;
    $('save').textContent = v ? 'Enregistrer les modifications' : 'Modifications enregistrées';
    $('save').disabled = !v;
  }
  function status(msg, kind = 'ok') {
    const s = $('status');
    s.className = 'note ' + kind;
    s.textContent = msg;
  }

  function renderCats() {
    const cats = [...CATEGORIES.map((c) => ({ id: c.id, titre: c.titre })), { id: 'cocktails', titre: 'Cocktails' }];
    $('cats').innerHTML = cats.map((c) =>
      `<button class="cat${c.id === state.cat ? ' on' : ''}" data-cat="${c.id}" aria-pressed="${c.id === state.cat}">${esc(c.titre)}</button>`).join('');
  }

  function render() {
    renderCats();
    if (state.cat === 'cocktails') return renderCocktails();
    const cat = CATEGORIES.find((c) => c.id === state.cat);
    const items = state.produits.filter((p) => p.categorie === state.cat);
    let html = `<h2>${esc(cat.titreCarte)}</h2>
      <div class="grid-head"><span>Produit</span><span style="text-align:right">Prix (€)</span><span style="text-align:center">Dispo</span><span></span></div>`;
    for (const p of items) {
      const extra = [p.sous_categorie, p.unite].filter(Boolean).join(' · ');
      html += `<div class="line" data-id="${p.id}">
        <div><label class="sr-only" for="n-${p.id}">Nom</label><input class="inp ghost" id="n-${p.id}" data-f="nom" value="${esc(p.nom)}" placeholder="Nom du produit">${extra ? `<div class="sub-unit">${esc(extra)}</div>` : ''}</div>
        <div><label class="sr-only" for="p-${p.id}">Prix de ${esc(p.nom)}</label><input class="inp num" id="p-${p.id}" data-f="prix" inputmode="decimal" value="${toInput(p.prix)}" placeholder="—"></div>
        <input type="checkbox" class="check" data-f="dispo" aria-label="${esc(p.nom)} disponible"${p.dispo ? ' checked' : ''}>
        <button class="icon-btn" data-del aria-label="Supprimer ${esc(p.nom)}">${TRASH}</button>
      </div>`;
    }
    if (!items.length) html += '<p style="color:var(--dim)">Aucun produit dans cette catégorie.</p>';
    $('list').innerHTML = html;
    $('add').textContent = '+ Ajouter un produit';
  }

  function renderCocktails() {
    let html = '<div class="note">Touchez la photo pour prendre le cocktail en photo avec le téléphone ou en choisir une dans la galerie.</div>';
    for (const s of SECTIONS) {
      const items = state.cocktails.filter((c) => c.section === s.id);
      if (!items.length) continue;
      html += `<h2>${esc(s.titre)}</h2>`;
      for (const c of items) {
        html += `<div class="card" data-id="${c.id}">
          <button class="ph${c.photo_url ? '' : ' empty'}" data-photo aria-label="${c.photo_url ? 'Changer' : 'Ajouter'} la photo de ${esc(c.nom)}">
            ${c.photo_url ? `<img src="${esc(c.photo_url)}" alt="">` : CAMERA + 'Photo'}
          </button>
          <div style="flex:1;min-width:0">
            <div class="nm">${esc(c.nom || 'Nouveau cocktail')}</div><div class="sm">${esc(c.classique)}</div>
            <div class="acts">
              <label class="sr-only" for="cp-${c.id}">Prix de ${esc(c.nom)}</label>
              <input class="inp num" id="cp-${c.id}" data-f="prix" inputmode="decimal" value="${toInput(c.prix)}" placeholder="€">
              <label class="dispo"><input type="checkbox" class="check" data-f="dispo"${c.dispo ? ' checked' : ''}> Dispo</label>
              <button class="icon-btn" data-del aria-label="Supprimer ${esc(c.nom)}">${TRASH}</button>
            </div>
            <details${c._open ? ' open' : ''}>
              <summary>Modifier le nom et la recette</summary>
              <div class="fields">
                <label class="sr-only" for="cn-${c.id}">Nom</label><input class="inp" id="cn-${c.id}" data-f="nom" value="${esc(c.nom)}" placeholder="Nom du cocktail">
                <label class="sr-only" for="cc-${c.id}">Cocktail classique</label><input class="inp" id="cc-${c.id}" data-f="classique" value="${esc(c.classique)}" placeholder="Classique (ex. Mojito)">
                <label class="sr-only" for="cd-${c.id}">Recette</label><textarea class="inp" id="cd-${c.id}" data-f="description" placeholder="Ingrédients">${esc(c.description)}</textarea>
                <label class="sr-only" for="ce-${c.id}">Recette en anglais</label><textarea class="inp" id="ce-${c.id}" data-f="description_en" placeholder="Ingrédients en anglais (facultatif)">${esc(c.description_en || '')}</textarea>
                <label class="sr-only" for="cs-${c.id}">Section</label>
                <select class="inp" id="cs-${c.id}" data-f="section">${SECTIONS.map((x) => `<option value="${x.id}"${x.id === c.section ? ' selected' : ''}>${esc(x.titre)}</option>`).join('')}</select>
              </div>
            </details>
          </div>
        </div>`;
      }
    }
    $('list').innerHTML = html;
    $('add').textContent = '+ Ajouter un cocktail';
  }

  function find(el) {
    const host = el.closest('[data-id]');
    if (!host) return null;
    const arr = state.cat === 'cocktails' ? state.cocktails : state.produits;
    return { host, arr, row: arr.find((r) => r.id === host.dataset.id) };
  }

  $('cats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    state.cat = b.dataset.cat;
    render();
  });

  $('list').addEventListener('input', (e) => {
    const f = e.target.dataset.f;
    const hit = f && find(e.target);
    if (!hit || !hit.row) return;
    if (f === 'dispo') hit.row.dispo = e.target.checked;
    else if (f === 'prix') {
      const v = parsePrix(e.target.value);
      hit.row.prix = v;
      e.target.setAttribute('aria-invalid', Number.isNaN(v));
      e.target.style.borderColor = Number.isNaN(v) ? '#c86a5e' : '';
    } else hit.row[f] = e.target.value;
    setDirty();
  });

  $('list').addEventListener('change', (e) => {
    if (e.target.dataset.f === 'section') {
      const hit = find(e.target);
      hit.row._open = true;
      render();
    }
  });

  $('list').addEventListener('click', (e) => {
    const del = e.target.closest('[data-del]');
    if (del) {
      const hit = find(del);
      if (!hit || !confirm(`Supprimer « ${hit.row.nom || 'ce produit'} » de la carte ?`)) return;
      hit.arr.splice(hit.arr.indexOf(hit.row), 1);
      (state.cat === 'cocktails' ? state.delC : state.delP).push(hit.row.id);
      setDirty();
      render();
      return;
    }
    const ph = e.target.closest('[data-photo]');
    if (ph) {
      state.photoFor = find(ph).row;
      $('file').value = '';
      $('file').click();
    }
  });

  $('file').addEventListener('change', async () => {
    const file = $('file').files[0];
    const row = state.photoFor;
    if (!file || !row) return;
    status('Envoi de la photo…', '');
    try {
      row.photo_url = await Api.uploadPhoto(file);
      setDirty();
      render();
      status('Photo ajoutée. Pensez à enregistrer.', '');
    } catch (err) {
      console.error(err);
      status("La photo n'a pas pu être envoyée : " + (err.message || err), 'err');
    }
  });

  $('add').addEventListener('click', () => {
    if (state.cat === 'cocktails') {
      state.cocktails.push({ id: newId(), section: 'signatures', nom: '', classique: '', description: '', prix: null, photo_url: '', description_en: '', dispo: true, _open: true });
    } else {
      state.produits.push({ id: newId(), categorie: state.cat, sous_categorie: '', nom: '', prix: null, unite: '', dispo: true });
    }
    setDirty();
    render();
    const inputs = $('list').querySelectorAll('[data-f="nom"]');
    if (inputs.length) inputs[inputs.length - 1].focus();
  });

  $('save').addEventListener('click', async () => {
    const all = [...state.produits, ...state.cocktails];
    if (all.some((r) => Number.isNaN(r.prix))) return status('Un prix est mal écrit (exemple attendu : 3,50).', 'err');
    if (all.some((r) => !String(r.nom).trim())) return status('Un produit ou cocktail n\'a pas de nom.', 'err');
    $('save').disabled = true;
    $('save').textContent = 'Enregistrement…';
    try {
      const clean = (rows) => rows.map(({ _open, ...r }) => r);
      await Api.saveProduits(clean(state.produits), state.delP);
      await Api.saveCocktails(clean(state.cocktails), state.delC);
      state.delP = []; state.delC = [];
      setDirty(false);
      status('Enregistré : les prix sont à jour sur le site.', 'ok');
    } catch (err) {
      console.error(err);
      setDirty(true);
      status("L'enregistrement a échoué : " + (err.message || err), 'err');
    }
  });

  window.addEventListener('beforeunload', (e) => {
    if (state.dirty) { e.preventDefault(); e.returnValue = ''; }
  });

  // ---------- Onglets ----------
  document.querySelectorAll('[data-panel]').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('[data-panel]').forEach((x) => {
      x.classList.toggle('on', x === b);
      x.setAttribute('aria-pressed', x === b);
    });
    ['prix', 'infos', 'soirees', 'wifi', 'aide'].forEach((p) => { $('panel-' + p).hidden = b.dataset.panel !== p; });
    if (b.dataset.panel === 'infos') fillMoment();
    $('savebar').hidden = b.dataset.panel !== 'prix';
  }));

  // ---------- Wifi ----------
  function drawQr() {
    const ssid = $('ssid').value.trim();
    $('qr-wifi').innerHTML = ssid ? Qr.svg(Qr.wifiString(ssid, $('pwd').value, $('sec').value), 'QR code wifi') : '';
    $('qr-site').innerHTML = Qr.svg(Qr.siteUrl(), 'QR code du site');
  }
  $('toggle-pwd').addEventListener('click', () => {
    const show = $('pwd').type === 'password';
    $('pwd').type = show ? 'text' : 'password';
    $('toggle-pwd').setAttribute('aria-label', show ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
  });
  $('save-wifi').addEventListener('click', async () => {
    const ws = $('wifi-status');
    ws.hidden = false;
    if (!$('ssid').value.trim()) { ws.className = 'note err'; ws.textContent = 'Indiquez le nom du réseau.'; return; }
    try {
      await Api.saveReglages({ wifi_ssid: $('ssid').value.trim(), wifi_pwd: $('pwd').value, wifi_sec: $('sec').value });
      drawQr();
      ws.className = 'note ok';
      ws.textContent = 'Wifi enregistré, QR code généré.';
    } catch (err) {
      console.error(err);
      ws.className = 'note err';
      ws.textContent = "L'enregistrement a échoué : " + (err.message || err);
    }
  });

  // ---------- Infos (horaires, contact, à la une) ----------
  const JOURS_FR = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  function renderHoraires(json) {
    let h = {};
    try { h = JSON.parse(json || '{}') || {}; } catch (e) { h = {}; }
    $('horaires').innerHTML = [1, 2, 3, 4, 5, 6, 0].map((d) => {
      const v = h[String(d)];
      const mode = !v ? 'ferme' : (v[2] === 'prive' ? 'prive' : 'ouvert');
      const opt = (val, txt) => `<option value="${val}"${val === mode ? ' selected' : ''}>${txt}</option>`;
      return `<div class="hrow" data-d="${d}">
        <label class="hday" for="hm-${d}">${JOURS_FR[d]}</label>
        <select class="inp" id="hm-${d}" data-mode>${opt('ouvert', 'Ouvert')}${opt('prive', 'Sur réservation privée')}${opt('ferme', 'Fermé')}</select>
        <div class="htimes"${v ? '' : ' hidden'}>
          <span>de</span><label class="sr-only" for="ho-${d}">Ouverture ${JOURS_FR[d]}</label><input class="inp" type="time" id="ho-${d}" data-o value="${v ? esc(v[0]) : '18:00'}">
          <span>à</span><label class="sr-only" for="hf-${d}">Fermeture ${JOURS_FR[d]}</label><input class="inp" type="time" id="hf-${d}" data-c value="${v ? esc(v[1]) : '01:00'}">
        </div>
      </div>`;
    }).join('');
  }
  $('horaires').addEventListener('change', (e) => {
    if (!e.target.hasAttribute('data-mode')) return;
    e.target.closest('.hrow').querySelector('.htimes').hidden = e.target.value === 'ferme';
  });
  // Format : {"4":["18:00","01:00"], "0":["18:00","01:00","prive"]} ; jour absent = fermé.
  function readHoraires() {
    const h = {};
    $('horaires').querySelectorAll('.hrow').forEach((r) => {
      const mode = r.querySelector('[data-mode]').value;
      if (mode === 'ferme') return;
      const slot = [r.querySelector('[data-o]').value || '18:00', r.querySelector('[data-c]').value || '01:00'];
      if (mode === 'prive') slot.push('prive');
      h[r.dataset.d] = slot;
    });
    return JSON.stringify(h);
  }
  let infosCache = {};
  function fillMoment() {
    const sel = $('i-moment');
    const cur = sel.value || infosCache.cocktail_moment || '';
    sel.innerHTML = '<option value="">— Aucun —</option>' + state.cocktails.filter((c) => c.nom)
      .map((c) => `<option value="${esc(c.id)}"${c.id === cur ? ' selected' : ''}>${esc(c.nom)}</option>`).join('');
  }
  function showInfos(i) {
    infosCache = i;
    renderHoraires(i.horaires);
    $('i-message').value = i.message || '';
    $('i-tel').value = i.telephone || '';
    $('i-wa').value = i.whatsapp || '';
    $('i-happy').value = i.happy_hour || '';
    $('i-happy-en').value = i.happy_hour_en || '';
    fillMoment();
    showAffiches(i);
  }

  // ---------- Affiches (plusieurs possibles) ----------
  // Stockées dans infos.affiches : [{ url, fin }]. Reprend l'ancienne affiche unique si besoin.
  let affs = [];
  function showAffiches(i) {
    try { affs = JSON.parse(i.affiches || '[]') || []; } catch (e) { affs = []; }
    if (!affs.length && i.affiche) affs = [{ url: i.affiche, fin: i.affiche_fin || '' }];
    renderAffiches();
  }
  function renderAffiches() {
    $('affiches').innerHTML = affs.length ? affs.map((a, k) => `<div class="aff-row" data-k="${k}">
        <img src="${esc(a.url)}" alt="Affiche ${k + 1}">
        <div class="aff-side">
          <label for="af-${k}">Afficher jusqu'au</label>
          <input class="inp" type="date" id="af-${k}" data-af value="${esc(a.fin)}">
          <div class="aff-btns">
            <button class="icon-btn" type="button" data-up aria-label="Monter l'affiche ${k + 1}"${k ? '' : ' disabled'}>↑</button>
            <button class="icon-btn" type="button" data-adel aria-label="Retirer l'affiche ${k + 1}">${TRASH}</button>
          </div>
        </div>
      </div>`).join('') : '<p style="color:var(--dim)">Aucune affiche.</p>';
  }
  function defaultFin() {
    // Par défaut : jusqu'à la dernière soirée prévue, sinon jusqu'à la fin du mois.
    const lastEv = ev.rows.map((r) => r.jour).filter(Boolean).sort().pop();
    const d = new Date(Api.today() + 'T12:00:00');
    const endMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0, 12).toISOString().slice(0, 10);
    return lastEv && lastEv >= Api.today() ? lastEv : endMonth;
  }
  $('affiches').addEventListener('input', (e) => {
    if (!e.target.hasAttribute('data-af')) return;
    affs[+e.target.closest('[data-k]').dataset.k].fin = e.target.value;
  });
  $('affiches').addEventListener('click', (e) => {
    const row = e.target.closest('[data-k]');
    if (!row) return;
    const k = +row.dataset.k;
    if (e.target.closest('[data-adel]')) {
      if (!confirm('Retirer cette affiche ?')) return;
      affs.splice(k, 1);
    } else if (e.target.closest('[data-up]') && k > 0) {
      [affs[k - 1], affs[k]] = [affs[k], affs[k - 1]];
    } else return;
    renderAffiches();
    note('affiche-status', 'Pensez à appuyer sur « Enregistrer les affiches ».', 'ok');
  });
  $('affiche-pick').addEventListener('click', () => $('affiche-file').click());
  $('affiche-file').addEventListener('change', async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    note('affiche-status', 'Envoi en cours…', 'ok');
    try {
      for (const f of files) affs.push({ url: await Api.uploadPhoto(f, 1800), fin: defaultFin() });
      renderAffiches();
      note('affiche-status', 'Affiche ajoutée : vérifiez la date puis appuyez sur « Enregistrer les affiches ».', 'ok');
    } catch (err) {
      console.error(err);
      renderAffiches();
      note('affiche-status', "L'envoi a échoué : " + (err.message || err), 'err');
    }
  });
  $('save-affiche').addEventListener('click', async () => {
    try {
      await Api.saveInfos({ affiches: JSON.stringify(affs), affiche: '', affiche_fin: '' });
      note('affiche-status', affs.length ? 'Affiches enregistrées : elles sont sur le site.' : 'Aucune affiche sur le site.', 'ok');
    } catch (err) {
      console.error(err);
      note('affiche-status', "L'enregistrement a échoué : " + (err.message || err), 'err');
    }
  });
  function note(id, msg, kind) { const n = $(id); n.hidden = false; n.className = 'note ' + kind; n.textContent = msg; }
  const badNum = (x) => x && /\D/.test(x.replace(/[\s.\-()]/g, '').replace(/^\+/, ''));
  $('save-infos').addEventListener('click', async () => {
    const tel = $('i-tel').value.trim(), wa = $('i-wa').value.trim();
    const bad = [tel, wa].find(badNum);
    if (bad) return note('infos-status', `Numéro mal écrit : « ${bad} ».`, 'err');
    const obj = { horaires: readHoraires(), message: $('i-message').value.trim(), telephone: tel, whatsapp: wa,
      happy_hour: $('i-happy').value.trim(), happy_hour_en: $('i-happy-en').value.trim(), cocktail_moment: $('i-moment').value };
    try {
      await Api.saveInfos(obj);
      infosCache = obj;
      note('infos-status', 'Infos enregistrées : elles sont à jour sur le site.', 'ok');
    } catch (err) {
      console.error(err);
      note('infos-status', "L'enregistrement a échoué : " + (err.message || err), 'err');
    }
  });

  // ---------- Agenda des soirées ----------
  const ev = { rows: [], del: [] };
  function renderEvents() {
    $('events').innerHTML = ev.rows.length ? ev.rows.map((e) => `<div class="evt" data-eid="${esc(e.id)}">
        <div class="evt-top">
          <label class="sr-only" for="ej-${e.id}">Date</label><input class="inp" type="date" id="ej-${e.id}" data-e="jour" value="${esc(e.jour)}">
          <label class="sr-only" for="eh-${e.id}">Heure</label><input class="inp" type="time" id="eh-${e.id}" data-e="heure" value="${esc(e.heure)}">
          <button class="icon-btn" data-edel aria-label="Supprimer la soirée ${esc(e.titre)}">${TRASH}</button>
        </div>
        <label class="sr-only" for="et-${e.id}">Titre</label><input class="inp" id="et-${e.id}" data-e="titre" value="${esc(e.titre)}" placeholder="Titre (ex. : Les Jeudis Tropicaux)">
        <label class="sr-only" for="ed-${e.id}">Description</label><textarea class="inp" id="ed-${e.id}" data-e="description" placeholder="Description (facultatif)">${esc(e.description)}</textarea>
      </div>`).join('') : '<p style="color:var(--dim)">Aucune soirée prévue.</p>';
  }
  $('events').addEventListener('input', (e) => {
    const f = e.target.dataset.e, host = e.target.closest('[data-eid]');
    if (!f || !host) return;
    const row = ev.rows.find((r) => r.id === host.dataset.eid);
    if (row) row[f] = e.target.value;
  });
  $('events').addEventListener('click', (e) => {
    const b = e.target.closest('[data-edel]');
    if (!b) return;
    const id = b.closest('[data-eid]').dataset.eid;
    const row = ev.rows.find((r) => r.id === id);
    if (!confirm(`Supprimer la soirée « ${row.titre || 'sans titre'} » ?`)) return;
    ev.rows = ev.rows.filter((r) => r.id !== id);
    ev.del.push(id);
    renderEvents();
  });
  $('add-event').addEventListener('click', () => {
    ev.rows.push({ id: newId(), jour: Api.today(), heure: '21:00', titre: '', description: '' });
    renderEvents();
    const t = $('events').querySelectorAll('[data-e="titre"]');
    t[t.length - 1].focus();
  });
  $('save-events').addEventListener('click', async () => {
    if (ev.rows.some((r) => !r.titre.trim() || !r.jour)) return note('events-status', 'Chaque soirée doit avoir une date et un titre.', 'err');
    try {
      const rows = ev.rows.map((r, i) => ({ id: r.id, jour: r.jour, heure: r.heure || '', titre: r.titre.trim(), description: (r.description || '').trim(), ordre: i + 1 }));
      await Api.saveEvenements(rows, ev.del);
      ev.del = [];
      note('events-status', 'Agenda enregistré : il est à jour sur le site.', 'ok');
    } catch (err) {
      console.error(err);
      note('events-status', "L'enregistrement a échoué : " + (err.message || err), 'err');
    }
  });

  // ---------- Connexion ----------
  async function start() {
    $('login').hidden = true;
    $('app').hidden = false;
    $('savebar').hidden = false;
    setDirty(false);
    status('Chargement…', '');
    try {
      [state.produits, state.cocktails] = await Promise.all([Api.produits(), Api.cocktails()]);
      const r = await Api.reglages();
      $('ssid').value = r.wifi_ssid || '';
      $('pwd').value = r.wifi_pwd || '';
      $('sec').value = r.wifi_sec || 'WPA';
      drawQr();
      const MAJ = "la mise à jour de la base (fichier maj-2) n'a peut-être pas été lancée.";
      try { showInfos(await Api.infos()); } catch (e) { console.error(e); showInfos({}); note('infos-status', 'Infos indisponibles : ' + MAJ, 'err'); }
      try { ev.rows = await Api.evenements(); renderEvents(); } catch (e) { console.error(e); renderEvents(); note('events-status', 'Agenda indisponible : ' + MAJ, 'err'); }
      status(Api.live ? 'Les prix enregistrés sont visibles immédiatement sur le site.'
        : 'Mode démo : les modifications restent dans ce navigateur.', Api.live ? 'ok' : '');
    } catch (err) {
      console.error(err);
      status('Chargement impossible : ' + (err.message || err), 'err');
    }
    render();
  }

  $('login').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('login-err').hidden = true;
    try {
      await Api.login($('email').value.trim(), $('password').value);
      start();
    } catch (err) {
      $('login-err').hidden = false;
      $('login-err').textContent = 'Connexion refusée : e-mail ou mot de passe incorrect.';
    }
  });

  $('logout').addEventListener('click', async () => {
    if (state.dirty && !confirm('Des modifications ne sont pas enregistrées. Se déconnecter quand même ?')) return;
    state.dirty = false;
    await Api.logout();
    location.reload();
  });

  (async () => {
    if (await Api.session()) return start();
    $('login').hidden = false;
    $('demo-note').hidden = Api.live;
  })();
})();
