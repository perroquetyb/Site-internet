(() => {
  const $ = (id) => document.getElementById(id);
  const TRASH = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
  const CAMERA = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';

  const state = {
    produits: [], cocktails: [], badges: {},
    delP: [], delC: [],
    cat: 'bieres', dirty: false, photoFor: null
  };

  // Traduction automatique : l'anglais est (re)traduit si vide, ou si le français a changé
  // alors que l'anglais n'a pas été retouché à la main. Sinon la correction du gérant est gardée.
  async function autoEn(fr, en, fr0, en0) {
    fr = String(fr || '').trim(); en = String(en || '').trim();
    if (!fr) return '';
    if (en && !(fr !== String(fr0 || '').trim() && en === String(en0 || '').trim())) return en;
    const t = await Api.traduire(fr).catch(() => '');
    return t || en;
  }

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
    // Rubriques de la catégorie (ex. : Vodkas — 4 cl, Rhums — 4 cl, Whiskys — 4 cl) : proposées dans la liste, ou à écrire.
    const rubs = [];
    items.forEach((p) => { if (p.sous_categorie && !rubs.includes(p.sous_categorie)) rubs.push(p.sous_categorie); });
    let html = `<h2>${esc(cat.titreCarte)}</h2>
      <p class="hint">« Rubrique » range le produit sous un titre de la carte (ex. : Whiskys — 4 cl) : choisissez-en une dans la liste ou écrivez-en une nouvelle. « Format » s'affiche à côté du nom (ex. : 4 cl, la bouteille). Le badge (Nouveau, Coup de cœur, Maison) s'affiche à côté du nom ; « Nouveau » le met aussi dans le filtre « Nouveautés ». Tout est facultatif.</p>
      <datalist id="rubriques">${rubs.map((r) => `<option value="${esc(r)}">`).join('')}</datalist>
      <div class="grid-head"><span>Produit</span><span style="text-align:right">Prix (€)</span><span style="text-align:center">Dispo</span><span></span></div>`;
    // Affichage groupé par rubrique, dans l'ordre de la carte (sans rubrique d'abord).
    const ordre = ['', ...rubs];
    // Un produit tout juste ajouté reste en bas de la liste (là où on l'a créé) jusqu'à l'enregistrement.
    const rang = (p) => (p._neuf ? 1e6 : ordre.indexOf(p.sous_categorie || ''));
    const vues = [...items].sort((a, b) => rang(a) - rang(b));
    let rubCourante = null;
    for (const p of vues) {
      if (!p._neuf && (p.sous_categorie || '') !== rubCourante) { rubCourante = p.sous_categorie || ''; if (rubCourante) html += `<div class="rub-titre">${esc(rubCourante)}</div>`; }
      html += `<div class="line" data-id="${p.id}">
        <div><label class="sr-only" for="n-${p.id}">Nom</label><input class="inp ghost" id="n-${p.id}" data-f="nom" value="${esc(p.nom)}" placeholder="Nom du produit">
          <div class="rub-champs">
            <label class="sr-only" for="r-${p.id}">Rubrique de ${esc(p.nom)}</label><input class="inp rub" id="r-${p.id}" data-f="sous_categorie" list="rubriques" value="${esc(p.sous_categorie || '')}" placeholder="Rubrique" autocomplete="off">
            <label class="sr-only" for="u-${p.id}">Format de ${esc(p.nom)}</label><input class="inp rub fmt" id="u-${p.id}" data-f="unite" value="${esc(p.unite || '')}" placeholder="Format" autocomplete="off">
            <label class="sr-only" for="b-${p.id}">Badge de ${esc(p.nom)}</label><select class="inp rub" id="b-${p.id}" data-badge>${['', 'nouveau', 'coeur', 'maison'].map((b) => `<option value="${b}"${(state.badges[p.id] || '') === b ? ' selected' : ''}>${{ '': 'Sans badge', nouveau: 'Nouveau', coeur: 'Coup de cœur', maison: 'Maison' }[b]}</option>`).join('')}</select>
          </div></div>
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
    let html = '<div class="note">Touchez la photo pour prendre le cocktail en photo, en choisir une dans le téléphone ou l’ordinateur, ou reprendre une photo déjà sur le site.</div>';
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
              <label class="sr-only" for="cb-${c.id}">Badge de ${esc(c.nom)}</label>
              <select class="inp badge-sel" id="cb-${c.id}" data-badge>${['', 'nouveau', 'coeur', 'maison'].map((b) => `<option value="${b}"${(state.badges[c.id] || '') === b ? ' selected' : ''}>${{ '': 'Sans badge', nouveau: 'Nouveau', coeur: 'Coup de cœur', maison: 'Maison' }[b]}</option>`).join('')}</select>
              <button class="icon-btn" data-del aria-label="Supprimer ${esc(c.nom)}">${TRASH}</button>
            </div>
            <details${c._open ? ' open' : ''}>
              <summary>Modifier le nom et la recette</summary>
              <div class="fields">
                <label class="sr-only" for="cn-${c.id}">Nom</label><input class="inp" id="cn-${c.id}" data-f="nom" value="${esc(c.nom)}" placeholder="Nom du cocktail">
                <label class="sr-only" for="cc-${c.id}">Cocktail classique</label><input class="inp" id="cc-${c.id}" data-f="classique" value="${esc(c.classique)}" placeholder="Classique (ex. Mojito)">
                <label class="sr-only" for="cd-${c.id}">Recette</label><textarea class="inp" id="cd-${c.id}" data-f="description" placeholder="Ingrédients">${esc(c.description)}</textarea>
                <label class="sr-only" for="ce-${c.id}">Recette en anglais</label><textarea class="inp" id="ce-${c.id}" data-f="description_en" placeholder="Ingrédients en anglais (traduits automatiquement à l'enregistrement)">${esc(c.description_en || '')}</textarea>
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
    if (e.target.hasAttribute('data-badge')) {
      const id = e.target.closest('[data-id]').dataset.id;
      if (e.target.value) state.badges[id] = e.target.value; else delete state.badges[id];
      setDirty();
      return;
    }
    if (e.target.dataset.f === 'sous_categorie') { render(); return; }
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
      const row = find(ph).row;
      state.photoFor = row;
      ouvrirChoixPhoto($('file'), (url) => { row.photo_url = url; setDirty(); render(); status('Photo choisie. Pensez à enregistrer.', ''); });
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
      state.produits.push({ id: newId(), categorie: state.cat, sous_categorie: '', nom: '', prix: null, unite: '', dispo: true, _neuf: true });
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
    status('Enregistrement en cours (et traduction des recettes en anglais)…', '');
    try {
      const clean = (rows) => rows.map(({ _open, _neuf, ...r }) => r);
      // Recettes : version anglaise remplie automatiquement.
      const orig = state.origC || {};
      for (const c of state.cocktails) {
        const o = orig[c.id] || {};
        c.description_en = await autoEn(c.description, c.description_en, o.d, o.e);
      }
      state.origC = Object.fromEntries(state.cocktails.map((c) => [c.id, { d: c.description, e: c.description_en }]));
      await Api.saveProduits(clean(state.produits), state.delP);
      await Api.saveCocktails(clean(state.cocktails), state.delC);
      // Badges : on ne garde que ceux des cocktails encore présents.
      const ids = new Set([...state.cocktails, ...state.produits].map((c) => c.id));
      state.badges = Object.fromEntries(Object.entries(state.badges).filter(([id]) => ids.has(id)));
      await Api.saveInfos({ badges: JSON.stringify(state.badges) });
      state.delP = []; state.delC = [];
      state.produits.forEach((p) => { delete p._neuf; });
      render();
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
    ['prix', 'infos', 'soirees', 'ambiance', 'resa', 'wifi', 'stats', 'aide'].forEach((p) => { $('panel-' + p).hidden = b.dataset.panel !== p; });
    if (b.dataset.panel === 'infos') fillMoment();
    if (b.dataset.panel === 'stats') Stats.charger();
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
    $('i-message-en').value = i.message_en || '';
    $('i-cap').value = i.priv_capacite || '';
    $('i-resa-soirees').value = i.resa_soirees_url || '';
    $('i-prof-nom').value = i.prof_jeudi_nom || '';
    $('i-prof-wa').value = i.prof_jeudi_whatsapp || '';
    $('i-form').value = i.priv_formules || '';
    $('i-form-en').value = i.priv_formules_en || '';
    fillMoment();
    showAffiches(i);
    showGalerie(i);
    showTableaux(i);
    showAvis(i);
    showAmbiance(i);
  }

  // ---------- Avis Google ----------
  // infos.avis_note (« 4,8 »), infos.avis_nombre, infos.avis : [{ nom, note, texte, texte_en }] (2 au plus).
  function showAvis(i) {
    $('av-note').value = i.avis_note || '';
    $('av-nb').value = i.avis_nombre || '';
    let a = [];
    try { a = JSON.parse(i.avis || '[]') || []; } catch (e) { a = []; }
    for (let k = 0; k < 2; k++) {
      const x = a[k] || {};
      $('av-nom-' + k).value = x.nom || '';
      $('av-note-' + k).value = String(x.note || 5);
      $('av-txt-' + k).value = x.texte || '';
    }
  }
  async function readAvis(o) {
    let avant = [];
    try { avant = JSON.parse(o.avis || '[]') || []; } catch (e) { avant = []; }
    const out = [];
    for (let k = 0; k < 2; k++) {
      const texte = $('av-txt-' + k).value.trim();
      if (!texte) continue;
      const old = avant.find((x) => x && x.texte === texte);
      out.push({ nom: $('av-nom-' + k).value.trim(), note: Number($('av-note-' + k).value) || 5, texte,
        texte_en: old && old.texte_en ? old.texte_en : await Api.traduire(texte).catch(() => '') });
    }
    return JSON.stringify(out);
  }

  // ---------- Ambiance : polaroïds et billets ----------
  // infos.polaroids : [{ url, legende, legende_en }] (3 cadres) ; infos.styles_musique : ["Afro vibes", …]
  const STYLES_DEFAUT = ["Afro vibes", "Amapiano", "Reggaeton", "Kizomba", "Zouk", "Reggae", "Rap FR & Old School", "Variété française", "Concerts live", "DJs", "Cours de danse", "Good vibes"];
  let pol = [], polOrig = [], styles = [], polCible = 0;
  function showAmbiance(i) {
    let p = [];
    try { p = JSON.parse(i.polaroids || '[]') || []; } catch (e) { p = []; }
    pol = [0, 1, 2].map((k) => ({ url: '', legende: '', legende_en: '', ...(p[k] || {}) }));
    polOrig = pol.map((x) => ({ ...x }));
    try { styles = JSON.parse(i.styles_musique || 'null'); } catch (e) { styles = null; }
    if (!Array.isArray(styles)) styles = STYLES_DEFAUT.slice();
    renderPolas();
    renderBillets();
  }
  function renderPolas() {
    $('pola-cadres').innerHTML = pol.map((p, k) => `<div class="pola-cadre" data-p="${k}">
        <div class="pola-photo"${p.url ? ` style="background-image:url('${esc(p.url)}')"` : ''}>${p.url ? `<button type="button" class="pola-x" data-pvide aria-label="Vider le cadre ${k + 1}">×</button>` : '<span>Cadre vide</span>'}</div>
        <label class="sr-only" for="pl-${k}">Légende du polaroïd ${k + 1}</label>
        <input class="pola-leg" id="pl-${k}" data-pleg value="${esc(p.legende)}" placeholder="Légende" maxlength="30">
        <div class="pola-choix"><button type="button" data-pchoix>📷 Choisir une photo</button></div>
      </div>`).join('');
  }
  function renderBillets() {
    $('billets-edit').innerHTML = styles.map((s, k) => `<span class="billet" style="--r:${['-3deg', '2deg', '-1deg', '3deg', '-2deg', '1deg'][k % 6]}">${esc(s)}<button type="button" data-bx="${k}" aria-label="Retirer ${esc(s)}">×</button></span>`).join('')
      || '<p style="color:var(--dim)">Aucun style : ajoutez-en un ci-dessous.</p>';
  }
  // ---------- Choisir une photo : téléphone / ordi, ou n'importe quelle photo déjà sur le site ----------
  const IMG_SITE = (f) => new URL('img/' + f, location.href).href;
  function photosDuSite() {
    const vu = new Set();
    const uniq = (l) => l.filter((u) => u && !vu.has(u) && vu.add(u));
    let galx = [], affx = [], polx = [];
    try { galx = gal.map((g) => g.url); } catch (e) { /* pas encore chargé */ }
    try { affx = affs.map((a) => a.url); } catch (e) { /* idem */ }
    try { polx = pol.map((p) => p.url); } catch (e) { /* idem */ }
    return [
      ['Le bar', uniq([IMG_SITE('facade.webp'), IMG_SITE('og.png')])],
      ["Photos d'ambiance", uniq(galx)],
      ['Photos des cocktails', uniq(state.cocktails.map((c) => c.photo_url))],
      ['Affiches des soirées', uniq(affx)],
      ['Polaroïds', uniq(polx)],
    ].filter(([, l]) => l.length);
  }
  let choixPhoto = null;
  // fichier : le champ <input type=file> à ouvrir ; site(url) : appelé avec la photo du site choisie.
  function ouvrirChoixPhoto(fichier, site) {
    choixPhoto = { fichier, site };
    $('photo-fen-drive').hidden = !(window.Drive && Drive.pret());
    $('photo-fen-liste').innerHTML = photosDuSite().map(([t, urls]) => `<h4>${esc(t)}</h4><div class="fenetre-grille">${urls.map((u) => `<button type="button" data-url="${esc(u)}"><img src="${esc(u)}" alt="" loading="lazy"></button>`).join('')}</div>`).join('');
    $('photo-fen').hidden = false;
  }
  function fermerChoixPhoto() { $('photo-fen').hidden = true; }
  // Panneau d'avancement (bas de l'écran) : barre qui avance, puis ✓ animé à la fin.
  function progres(txt, fait, total) {
    let b = $('progres');
    if (!b) { b = document.createElement('div'); b.id = 'progres'; b.setAttribute('role', 'status'); b.setAttribute('aria-live', 'polite'); document.body.appendChild(b); }
    clearTimeout(progres.t);
    const pct = total ? Math.round((fait / total) * 100) : 0;
    b.className = 'progres';
    b.innerHTML = `<span class="progres-txt">${esc(txt)}</span><span class="progres-barre"><i style="width:${Math.max(pct, 6)}%"></i></span>`;
    b.hidden = false;
  }
  function progresFin(txt, ok = true) {
    progres('', 1, 1);
    const b = $('progres');
    b.className = 'progres ' + (ok ? 'fin' : 'erreur');
    b.innerHTML = `<span class="progres-ico" aria-hidden="true">${ok ? '✓' : '!'}</span><span class="progres-txt">${esc(txt)}</span><button type="button" class="progres-x" aria-label="Fermer">×</button>`;
    b.querySelector('.progres-x').onclick = () => { b.hidden = true; };
    progres.t = setTimeout(() => { b.hidden = true; }, ok ? 6000 : 15000);
  }
  // Photos du Drive : elles passent ensuite par le même chemin qu'une photo du téléphone (compression, envoi, légende…).
  async function depuisDrive(champ) {
    try {
      const fichiers = await Drive.choisir({ plusieurs: champ.multiple, suivi: (k, n) => progres(`☁️ Récupération depuis le Drive : photo ${k + 1} sur ${n}…`, k, n) });
      if (!fichiers.length) { const b = $('progres'); if (b) b.hidden = true; return; }
      const dt = new DataTransfer();
      (champ.multiple ? fichiers : fichiers.slice(0, 1)).forEach((f) => dt.items.add(f));
      champ.files = dt.files;
      champ.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (err) {
      console.error(err);
      progresFin('Drive du Perroquet : ' + (err.message || err), false);
    }
  }
  $('photo-fen').addEventListener('click', (e) => {
    if (!choixPhoto) return;
    const b = e.target.closest('[data-url]');
    if (b) { fermerChoixPhoto(); choixPhoto.site(b.dataset.url); return; }
    if (e.target.closest('#photo-fen-tel')) { fermerChoixPhoto(); choixPhoto.fichier.value = ''; choixPhoto.fichier.click(); return; }
    if (e.target.closest('#photo-fen-drive')) { fermerChoixPhoto(); depuisDrive(choixPhoto.fichier); return; }
    if (e.target.closest('#photo-fen-x') || e.target === $('photo-fen')) fermerChoixPhoto();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('photo-fen').hidden) fermerChoixPhoto(); });
  $('pola-cadres').addEventListener('input', (e) => {
    if (e.target.hasAttribute('data-pleg')) pol[+e.target.closest('[data-p]').dataset.p].legende = e.target.value;
  });
  $('pola-cadres').addEventListener('click', (e) => {
    const c = e.target.closest('[data-p]');
    if (!c) return;
    polCible = +c.dataset.p;
    if (e.target.closest('[data-pvide]')) { pol[polCible].url = ''; renderPolas(); note('amb-status', "Pensez à appuyer sur « Enregistrer l'ambiance ».", 'ok'); }
    else if (e.target.closest('[data-pchoix]') || e.target.closest('.pola-photo')) {
      ouvrirChoixPhoto($('pola-file'), (url) => { pol[polCible].url = url; renderPolas(); note('amb-status', "Pensez à appuyer sur « Enregistrer l'ambiance ».", 'ok'); });
    }
  });
  $('pola-file').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      note('amb-status', 'Envoi de la photo…', 'ok');
      pol[polCible].url = await Api.uploadPhoto(f, 1200);
      renderPolas();
      note('amb-status', "Photo ajoutée : appuyez sur « Enregistrer l'ambiance ».", 'ok');
    } catch (err) {
      console.error(err);
      note('amb-status', "L'envoi a échoué : " + (err.message || err), 'err');
    }
  });
  $('billets-edit').addEventListener('click', (e) => {
    const b = e.target.closest('[data-bx]');
    if (!b) return;
    styles.splice(+b.dataset.bx, 1);
    renderBillets();
  });
  function ajouterBillet() {
    const v = $('billet-nouveau').value.trim();
    if (!v) return;
    if (!styles.some((s) => s.toLowerCase() === v.toLowerCase())) styles.push(v);
    $('billet-nouveau').value = '';
    renderBillets();
  }
  $('billet-plus').addEventListener('click', ajouterBillet);
  $('billet-nouveau').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ajouterBillet(); } });
  $('save-amb').addEventListener('click', async () => {
    note('amb-status', 'Enregistrement et traduction des légendes…', 'ok');
    try {
      for (let k = 0; k < 3; k++) {
        const p = pol[k], o = polOrig[k] || {};
        p.legende = String(p.legende || '').trim();
        p.legende_en = await autoEn(p.legende, p.legende_en, o.legende, o.legende_en);
      }
      await Api.saveInfos({ polaroids: JSON.stringify(pol), styles_musique: JSON.stringify(styles) });
      polOrig = pol.map((x) => ({ ...x }));
      note('amb-status', "Ambiance enregistrée : elle est à jour sur l'accueil.", 'ok');
    } catch (err) {
      console.error(err);
      note('amb-status', "L'enregistrement a échoué : " + (err.message || err), 'err');
    }
  });

  // ---------- Photos d'ambiance ----------
  // Stockées dans infos.galerie : [{ url, legende, legende_en }], dans l'ordre d'affichage.
  let gal = [], galOrig = {};
  function showGalerie(i) {
    try { gal = JSON.parse(i.galerie || '[]') || []; } catch (e) { gal = []; }
    galOrig = Object.fromEntries(gal.map((g) => [g.url, { ...g }]));
    renderGalerie();
  }
  // Une carte cliquable par soir (+ « Toutes les soirées ») : on l'ouvre pour voir et ajouter ses photos.
  const GAL_JOURS = [['4', 'Jeudi', '#ff1f3d'], ['5', 'Vendredi', '#d4a537'], ['6', 'Samedi', '#1b6b3f'], ['', 'Toutes les soirées', '#e8c47e']];
  let galOuvert = '4';
  const soirDePhoto = (g) => String(g.soir || '');
  function renderGalerie() {
    const cartes = GAL_JOURS.map(([v, nom, c]) => {
      const ph = gal.filter((g) => soirDePhoto(g) === v);
      return `<button type="button" class="gal-jour${galOuvert === v ? ' ouvert' : ''}" data-gjour="${v}" aria-expanded="${galOuvert === v}" style="--c:${c}">
        <span class="gal-jour-nom">${esc(nom)}</span>
        <span class="gal-jour-nb">${ph.length ? `${ph.length} photo${ph.length > 1 ? 's' : ''}` : 'Aucune photo'}</span>
        <span class="gal-jour-mini" aria-hidden="true">${ph.slice(0, 3).map((g) => `<img src="${esc(g.url)}" alt="" loading="lazy">`).join('') || '<i>＋</i>'}</span>
      </button>`;
    }).join('');
    const [, nomOuvert, cOuvert] = GAL_JOURS.find(([v]) => v === galOuvert);
    const lignes = gal.map((g, k) => [g, k]).filter(([g]) => soirDePhoto(g) === galOuvert);
    const ancien = document.getElementById('gal-planche'), haut = ancien ? ancien.scrollTop : 0;
    $('galerie').innerHTML = `<div class="gal-jours">${cartes}</div>
      <div class="gal-jour-detail" style="--c:${cOuvert}">
        <h3>${esc(nomOuvert === 'Toutes les soirées' ? 'Photos pour toutes les soirées' : 'Photos du ' + nomOuvert.toLowerCase())}</h3>
        ${lignes.length ? `<p class="tab-planche-aide">Touchez une photo pour sa légende, son soir, sa place ou la retirer.</p>
        <div class="tab-zone"><div class="tab-liste gal-planche" id="gal-planche">${lignes.map(([g, k], n) => `<button type="button" class="tab-vig${k === galFiche ? ' sel' : ''}" data-gk="${k}" aria-label="Photo ${n + 1}">
          <img src="${esc(g.url)}" alt="" loading="lazy"><span class="gal-vig-n">${n + 1}</span>${g.legende ? '<span class="gal-vig-leg" title="A une légende">💬</span>' : ''}</button>`).join('')}</div><div class="tab-fondu" id="gal-fondu"></div></div>
        <p class="tab-defile" id="gal-defile"></p>` : `<p class="gal-vide">Aucune photo ${galOuvert ? 'pour ce soir' : 'commune'} pour le moment.</p>`}
        <button class="add gal-jour-add" type="button" data-gadd>+ Ajouter des photos ${esc(galOuvert ? 'du ' + nomOuvert.toLowerCase() : 'pour toutes les soirées')}</button>
      </div>`;
    const pl = document.getElementById('gal-planche');
    if (pl) { pl.scrollTop = haut; pl.addEventListener('scroll', galDefile, { passive: true }); galHauteur(); if (window.ResizeObserver) new ResizeObserver(galHauteur).observe(pl); }
    if (galFiche !== null) remplirGalFiche();
  }
  // Planche des photos : exactement 2 rangées visibles (téléphone et ordinateur), le reste défile dedans
  function galHauteur() {
    const l = document.getElementById('gal-planche'); if (!l) return;
    const v = l.querySelector('.tab-vig'); if (!v || !v.offsetHeight) return;
    const gap = parseFloat(getComputedStyle(l).rowGap) || 8;
    l.style.height = (v.offsetHeight * 2 + gap) + 'px';
    galDefile();
  }
  function galDefile() {
    const l = document.getElementById('gal-planche'); if (!l) return;
    const nb = l.children.length, plus = l.scrollHeight > l.clientHeight + 4, bas = l.scrollTop + l.clientHeight >= l.scrollHeight - 4;
    const v = l.querySelector('.tab-vig'), cols = Math.max(1, Math.round(l.clientWidth / v.offsetWidth));
    const vus = Math.ceil((l.scrollTop + l.clientHeight - 2) / (l.scrollHeight / Math.ceil(nb / cols))) * cols, reste = Math.max(0, nb - vus);
    $('gal-fondu').style.opacity = plus && !bas ? 1 : 0;
    $('gal-defile').className = 'tab-defile' + (bas ? ' fin' : '');
    $('gal-defile').innerHTML = !plus ? '' : bas || !reste ? '<span class="tab-fl-d">↓</span> C’est la dernière : remontez pour revenir au début'
      : `<span class="tab-fl-d">↓</span> Faites glisser : encore ${reste} photo${reste > 1 ? 's' : ''}`;
  }

  // ---- Fiche d'une photo (monte du bas ; se ferme avec ✕, Échap ou en touchant à côté) ----
  let galFiche = null;   // indice dans gal de la photo ouverte
  const gFiche = document.createElement('div');
  gFiche.className = 'tab-fiche gal-fiche'; gFiche.setAttribute('role', 'dialog'); gFiche.setAttribute('aria-label', 'Réglages de la photo');
  gFiche.innerHTML = `<div class="tab-poignee"></div><button type="button" class="tab-x" aria-label="Fermer">✕</button>
    <div class="tab-fiche-haut"><img id="gf-img" alt=""><div><b id="gf-titre"></b><small>Touchez ✕ ou à côté pour fermer</small></div></div>
    <label class="tab-lbl" for="gf-leg">Légende (facultatif)</label>
    <input class="inp" id="gf-leg" placeholder="Ex. : Soirée kizomba" maxlength="80" enterkeyhint="done">
    <span class="tab-lbl">Soirée (page Soirées)</span>
    <div class="gal-soirs" id="gf-soirs">${[['4', 'Jeudi'], ['5', 'Vendredi'], ['6', 'Samedi'], ['', 'Toutes']].map(([v, n]) => `<button type="button" data-gfsoir="${v}">${n}</button>`).join('')}</div>
    <span class="tab-lbl">Place dans la liste</span>
    <div class="gal-place"><button type="button" data-gfplace="-1" aria-label="Avancer d'une place">‹ Avant</button><span id="gf-place"></span><button type="button" data-gfplace="1" aria-label="Reculer d'une place">Après ›</button></div>
    <button type="button" class="btn tab-suppr" id="gf-suppr">🗑 Retirer cette photo</button>
    <p class="tab-auto gal-rappel">Mis en ligne avec « Enregistrer les photos ».</p>`;
  document.body.appendChild(gFiche);
  const memeSoir = (k) => gal.map((g, j) => j).filter((j) => soirDePhoto(gal[j]) === soirDePhoto(gal[k]));
  const NOMS_SOIR = { '4': 'du jeudi', '5': 'du vendredi', '6': 'du samedi', '': 'de toutes les soirées' };
  function remplirGalFiche() {
    const g = gal[galFiche]; if (!g) return fermerGalFiche();
    const liste = memeSoir(galFiche), n = liste.indexOf(galFiche);
    gFiche.querySelector('#gf-img').src = g.url;
    gFiche.querySelector('#gf-titre').textContent = `Photo ${n + 1} sur ${liste.length} ${NOMS_SOIR[soirDePhoto(g)] || ''}`;
    const leg = gFiche.querySelector('#gf-leg'); if (document.activeElement !== leg) leg.value = g.legende || '';
    gFiche.querySelectorAll('[data-gfsoir]').forEach((b) => b.classList.toggle('on', b.dataset.gfsoir === soirDePhoto(g)));
    gFiche.querySelector('#gf-place').textContent = `${n + 1} / ${liste.length}`;
    gFiche.querySelector('[data-gfplace="-1"]').disabled = n === 0;
    gFiche.querySelector('[data-gfplace="1"]').disabled = n === liste.length - 1;
  }
  function ouvrirGalFiche(k) {
    galFiche = k; remplirGalFiche(); gFiche.classList.add('on');
    document.querySelectorAll('#gal-planche .tab-vig').forEach((b) => b.classList.toggle('sel', +b.dataset.gk === k));
  }
  function fermerGalFiche() {
    if (!gFiche.classList.contains('on')) return;
    gFiche.classList.remove('on'); galFiche = null;
    document.querySelectorAll('#gal-planche .tab-vig.sel').forEach((b) => b.classList.remove('sel'));
  }
  gFiche.querySelector('.tab-x').onclick = gFiche.querySelector('.tab-poignee').onclick = fermerGalFiche;
  document.addEventListener('click', (e) => {
    if (!gFiche.classList.contains('on') || !e.target.isConnected || gFiche.contains(e.target) || e.target.closest('#gal-planche .tab-vig')) return;
    fermerGalFiche();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fermerGalFiche(); });
  gFiche.querySelector('#gf-leg').addEventListener('input', (e) => {
    if (galFiche === null) return;
    const avant = !!gal[galFiche].legende; gal[galFiche].legende = e.target.value;
    if (avant !== !!e.target.value) renderGalerie();
    note('gal-status', 'Pensez à appuyer sur « Enregistrer les photos ».', 'ok');
  });
  gFiche.querySelector('#gf-leg').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
  gFiche.addEventListener('click', (e) => {
    if (galFiche === null) return;
    const s = e.target.closest('[data-gfsoir]'), p = e.target.closest('[data-gfplace]');
    if (s) {
      if (s.dataset.gfsoir === soirDePhoto(gal[galFiche])) return;
      gal[galFiche].soir = s.dataset.gfsoir;
      const nom = NOMS_SOIR[s.dataset.gfsoir];
      fermerGalFiche(); renderGalerie();
      note('gal-status', `Photo déplacée dans les photos ${nom}. Pensez à appuyer sur « Enregistrer les photos ».`, 'ok');
    } else if (p) {
      const liste = memeSoir(galFiche), n = liste.indexOf(galFiche), m = n + +p.dataset.gfplace;
      if (m < 0 || m >= liste.length) return;
      const k2 = liste[m];
      [gal[galFiche], gal[k2]] = [gal[k2], gal[galFiche]];
      galFiche = k2; renderGalerie(); ouvrirGalFiche(k2);
      const pl = document.getElementById('gal-planche'), b = pl && pl.querySelector(`[data-gk="${k2}"]`);
      if (b) b.scrollIntoView({ block: 'nearest' });
      note('gal-status', 'Pensez à appuyer sur « Enregistrer les photos ».', 'ok');
    } else if (e.target.closest('#gf-suppr')) {
      if (!confirm('Retirer cette photo ?')) return;
      gal.splice(galFiche, 1); fermerGalFiche(); renderGalerie();
      note('gal-status', 'Photo retirée. Pensez à appuyer sur « Enregistrer les photos ».', 'ok');
    }
  });
  $('galerie').addEventListener('click', (e) => {
    const carte = e.target.closest('[data-gjour]');
    if (carte) { fermerGalFiche(); galOuvert = carte.dataset.gjour; const pl = document.getElementById('gal-planche'); if (pl) pl.scrollTop = 0; renderGalerie(); const p2 = document.getElementById('gal-planche'); if (p2) p2.scrollTop = 0; return; }
    if (e.target.closest('[data-gadd]')) { $('gal-pick').click(); return; }
    const v = e.target.closest('[data-gk]');
    if (v) ouvrirGalFiche(+v.dataset.gk);
  });
  $('gal-pick').addEventListener('click', () => ouvrirChoixPhoto($('gal-file'), (url) => {
    gal.push({ url, legende: '', legende_en: '', soir: galOuvert });
    renderGalerie();
    note('gal-status', 'Photo ajoutée : appuyez sur « Enregistrer les photos ».', 'ok');
  }));
  $('gal-file').addEventListener('change', async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    const N = files.length;
    let n = 0;
    try {
      for (const f of files) {
        n++;
        const quoi = (e) => (e === 'conversion' ? 'conversion de la photo iPhone' : 'envoi sur le site');
        const msg = (e) => `Photo ${n} sur ${N} : ${quoi(e)}…`;
        progres(msg('envoi'), n - 1, N); note('gal-status', msg('envoi'), 'ok');
        const url = await Api.uploadPhoto(f, 1400, (e) => { progres(msg(e), n - 1, N); note('gal-status', msg(e), 'ok'); });
        gal.push({ url, legende: '', legende_en: '', soir: galOuvert });
        renderGalerie();
        const vigs = document.querySelectorAll('#gal-planche .tab-vig');
        if (vigs.length) { const d = vigs[vigs.length - 1]; d.classList.add('aff-nouvelle'); d.parentElement.scrollTop = d.parentElement.scrollHeight; }
        progres(`Photo ${n} sur ${N} ajoutée ✓`, n, N);
      }
      const fin = `${N > 1 ? N + ' photos ajoutées' : 'Photo ajoutée'}. Appuyez sur « Enregistrer les photos » pour les mettre en ligne.`;
      note('gal-status', fin, 'ok'); progresFin(fin);
    } catch (err) {
      console.error(err);
      const m = `L'envoi de la photo ${n} sur ${N} a échoué : ` + (err.message || err);
      note('gal-status', m, 'err'); progresFin(m, false);
    }
  });
  $('save-gal').addEventListener('click', async () => {
    note('gal-status', 'Enregistrement et traduction des légendes…', 'ok');
    try {
      for (const g of gal) {
        const o = galOrig[g.url] || {};
        g.legende = String(g.legende || '').trim();
        g.legende_en = await autoEn(g.legende, g.legende_en, o.legende, o.legende_en);
      }
      await Api.saveInfos({ galerie: JSON.stringify(gal) });
      galOrig = Object.fromEntries(gal.map((g) => [g.url, { ...g }]));
      note('gal-status', gal.length ? `${gal.length} photo${gal.length > 1 ? 's' : ''} en ligne sur le site.` : 'Aucune photo sur le site.', 'ok');
      progresFin(gal.length ? `C'est en ligne : ${gal.length} photo${gal.length > 1 ? 's' : ''} d'ambiance sur le site.` : 'Aucune photo sur le site.');
    } catch (err) {
      console.error(err);
      note('gal-status', "L'enregistrement a échoué : " + (err.message || err), 'err');
    }
  });

  // ---------- Le mur des tableaux (photos du dossier TABLEAUX du Drive) ----------
  // infos.tableaux : [{ id, url, depot, date, masque }] rempli par la fonction Supabase « tableaux-drive ».
  // Le gérant peut cacher un tableau, corriger sa date, ou retirer un tableau ajouté depuis son téléphone.
  let tabs = [];
  const jourIso = (d) => String(d || '').slice(0, 10);
  function showTableaux(i) {
    try { tabs = JSON.parse(i.tableaux || '[]') || []; } catch (e) { tabs = []; }
    tabs.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    let refus = [];
    try { refus = JSON.parse(i.tableaux_refuses || '[]') || []; } catch (e) { refus = []; }
    $('tab-refus').hidden = !refus.length;
    $('tab-refus').innerHTML = refus.length ? `<b>⛔ ${refus.length} photo${refus.length > 1 ? 's' : ''} pas mise${refus.length > 1 ? 's' : ''} sur le site</b>
      <ul>${refus.map((r) => `<li><span class="tab-nom">${esc(r.nom)}</span> : ${r.raison === 'format' ? 'le fichier n’est pas une photo lisible. Remplacez-la par une vraie photo.' : 'mal nommée. Renommez-la dans le Drive avec sa date en 6 chiffres <b>JJMMAA</b> (ex. 090526).'}</li>`).join('')}</ul>
      <span>Une fois renommée, elle arrive sur le site à la récupération suivante (ou « ↻ Récupérer maintenant »).</span>` : '';
    const der = i.tableaux_derniere ? new Date(i.tableaux_derniere) : null;
    $('tab-derniere').textContent = der && !isNaN(der) ? `Dernière récupération : ${der.toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}. ${tabs.length} tableau${tabs.length > 1 ? 'x' : ''}.` : 'Pas encore de récupération depuis le Drive.';
    renderTableaux();
  }
  // Planche contact : 3 rangées visibles, le reste défile dedans. Toucher un tableau ouvre sa fiche (en bas de l'écran).
  const MOIS_C = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const dateCourte = (iso) => { const d = new Date(jourIso(iso) + 'T12:00:00Z'); return isNaN(d) ? '' : `${d.getUTCDate()} ${MOIS_C[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`; };
  const dateLongue = (iso) => { const d = new Date(jourIso(iso) + 'T12:00:00Z'); return isNaN(d) ? '' : d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); };
  let tabOuvert = null;   // id du tableau dont la fiche est ouverte
  function renderTableaux() {
    $('tab-liste').innerHTML = tabs.length ? tabs.map((x) => `<button type="button" class="tab-vig${x.masque ? ' off' : ''}${x.id === tabOuvert ? ' sel' : ''}" data-tid="${esc(x.id)}" aria-label="Tableau du ${esc(dateCourte(x.date))}">
        <img src="${esc(x.url)}" alt="" loading="lazy"><span class="tab-vig-date">${esc(dateCourte(x.date))}</span>${x.source === 'appareil' ? '<span class="tab-vig-ico" title="Ajouté depuis le téléphone">📷</span>' : ''}${x.masque ? '<span class="tab-vig-cache">Caché</span>' : ''}</button>`).join('')
      : '<p class="hint">Aucun tableau pour l\'instant : touchez « 📷 Ajouter un tableau depuis le téléphone », ou déposez une photo nommée JJMMAA dans le dossier TABLEAUX du Drive.</p>';
    hauteurPlanche();
    if (tabOuvert) remplirFiche();
  }
  // Hauteur = exactement 3 rangées de vignettes
  function hauteurPlanche() {
    const l = $('tab-liste'), v = l.querySelector('.tab-vig');
    if (!v || !v.offsetHeight) { l.style.height = ''; majDefile(); return; }
    const gap = parseFloat(getComputedStyle(l).rowGap) || 8;
    l.style.height = (v.offsetHeight * 3 + gap * 2) + 'px';
    majDefile();
  }
  function majDefile() {
    const l = $('tab-liste'), plus = l.scrollHeight > l.clientHeight + 4;
    const bas = l.scrollTop + l.clientHeight >= l.scrollHeight - 4;
    $('tab-fondu').style.opacity = plus && !bas ? 1 : 0;
    const v = l.querySelector('.tab-vig'), cols = v ? Math.max(1, Math.round(l.clientWidth / v.offsetWidth)) : 3;
    const vus = v ? Math.ceil((l.scrollTop + l.clientHeight - 2) / (l.scrollHeight / Math.ceil(tabs.length / cols))) * cols : tabs.length;
    const reste = Math.max(0, tabs.length - vus);
    $('tab-defile').className = 'tab-defile' + (bas ? ' fin' : '');
    $('tab-defile').innerHTML = !plus ? '' : bas || !reste ? '<span class="tab-fl-d">↓</span> C’est le plus ancien : remontez pour revenir aux récents'
      : `<span class="tab-fl-d">↓</span> Faites glisser la planche : encore ${reste} tableau${reste > 1 ? 'x' : ''} plus ancien${reste > 1 ? 's' : ''}`;
  }
  $('tab-liste').addEventListener('scroll', majDefile, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(() => hauteurPlanche()).observe($('tab-liste'));

  // ---- Fiche d'un tableau (monte du bas ; se ferme avec ✕, Échap ou en touchant à côté) ----
  const fiche = document.createElement('div');
  fiche.className = 'tab-fiche'; fiche.id = 'tab-fiche'; fiche.setAttribute('role', 'dialog'); fiche.setAttribute('aria-label', 'Réglages du tableau');
  fiche.innerHTML = `<div class="tab-poignee"></div><button type="button" class="tab-x" aria-label="Fermer">✕</button>
    <div class="tab-fiche-haut"><img id="tf-img" alt=""><div><b id="tf-titre"></b><small>Touchez ✕ ou à côté pour fermer</small></div></div>
    <span class="tab-lbl">Date du tableau</span>
    <label class="tab-jour"><span class="tab-jour-txt" id="tf-jour"></span><span class="tab-jour-ico">📅 Changer</span>
      <input type="date" id="tf-date" aria-label="Choisir la date du tableau"></label>
    <div class="tab-rapides"><button type="button" data-j="-1">‹ 1 jour</button><button type="button" data-j="1">1 jour ›</button><button type="button" data-j="hier">Hier</button><button type="button" data-j="auj">Aujourd'hui</button></div>
    <p class="tab-auto" id="tf-auto"></p>
    <label class="priv-ok tab-voir"><input type="checkbox" class="check" id="tf-voir"> <span>Afficher sur le site</span></label>
    <button type="button" class="btn tab-suppr" id="tf-suppr">🗑 Retirer ce tableau du site</button>
    <p class="tab-enreg" id="tf-enreg" role="status"></p>`;
  document.body.appendChild(fiche);
  const tfDate = fiche.querySelector('#tf-date');
  const dateNative = tfDate.type === 'date';   // très vieux téléphone : champ texte visible à la place
  if (!dateNative) { fiche.classList.add('sans-calendrier'); tfDate.placeholder = 'JJ/MM/AAAA'; }
  const tabCourant = () => tabs.find((x) => x.id === tabOuvert);
  function remplirFiche() {
    const t = tabCourant(); if (!t) return fermerFiche();
    fiche.querySelector('#tf-img').src = t.url;
    fiche.querySelector('#tf-titre').textContent = 'Tableau du ' + dateCourte(t.date);
    fiche.querySelector('#tf-jour').textContent = dateLongue(t.date);
    tfDate.max = Api.today();
    tfDate.value = dateNative ? jourIso(t.date) : jourIso(t.date).split('-').reverse().join('/');
    fiche.querySelector('#tf-auto').innerHTML = (t.manuel ? 'Date choisie à la main : elle ne changera plus toute seule.'
      : t.source === 'appareil' ? 'Date mise automatiquement : <b>jour de l\'ajout</b> (ou date du nom de la photo).'
      : 'Date mise automatiquement : <b>lue dans le nom de la photo</b> (JJMMAA).')
      + `<br>${t.source === 'appareil' ? '📷 Ajouté depuis le téléphone' : '📂 Déposé dans le Drive'} le ${esc(new Date(t.depot || t.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: '2-digit' }))}`;
    fiche.querySelector('#tf-voir').checked = !t.masque;
    fiche.querySelector('#tf-suppr').hidden = t.source !== 'appareil';
  }
  function ouvrirFiche(id) {
    tabOuvert = id; fiche.querySelector('#tf-enreg').textContent = '';
    remplirFiche(); fiche.classList.add('on');
    $('tab-liste').querySelectorAll('.tab-vig').forEach((b) => b.classList.toggle('sel', b.dataset.tid === id));
  }
  function fermerFiche() {
    if (!fiche.classList.contains('on')) return;
    fiche.classList.remove('on'); tabOuvert = null;
    $('tab-liste').querySelectorAll('.tab-vig.sel').forEach((b) => b.classList.remove('sel'));
  }
  $('tab-liste').addEventListener('click', (e) => { const b = e.target.closest('.tab-vig'); if (b) ouvrirFiche(b.dataset.tid); });
  fiche.querySelector('.tab-x').onclick = fiche.querySelector('.tab-poignee').onclick = fermerFiche;
  document.addEventListener('click', (e) => {
    if (!fiche.classList.contains('on') || !e.target.isConnected || fiche.contains(e.target) || e.target.closest('.tab-vig')) return;
    fermerFiche();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fermerFiche(); });
  // Enregistrement automatique (un court instant après le dernier changement)
  let tabMinuteur = null;
  function enregistrerTableaux() {
    const s = fiche.querySelector('#tf-enreg');
    s.className = 'tab-enreg'; s.textContent = 'Enregistrement…';
    clearTimeout(tabMinuteur);
    tabMinuteur = setTimeout(async () => {
      try {
        await Api.saveInfos({ tableaux: JSON.stringify(tabs) });
        s.textContent = 'Enregistré ✓';
        const n = tabs.filter((x) => !x.masque).length;
        note('tab-status', `${n} tableau${n > 1 ? 'x' : ''} sur le mur de l'accueil.`, 'ok');
      } catch (err) {
        console.error(err);
        s.className = 'tab-enreg err'; s.textContent = "L'enregistrement a échoué : " + (err.message || err);
      }
    }, 350);
  }
  function changerDate(iso) {
    const t = tabCourant(); if (!t || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
    if (iso > Api.today()) iso = Api.today();   // un tableau ne peut pas être dans le futur
    t.date = iso + 'T12:00:00Z'; t.manuel = true;
    tabs.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    renderTableaux(); enregistrerTableaux();
  }
  // Le calendrier du téléphone s'ouvre en touchant n'importe où sur la date (iPhone : roulettes, Android : calendrier)
  fiche.querySelector('.tab-jour').addEventListener('click', () => { if (dateNative && tfDate.showPicker) { try { tfDate.showPicker(); } catch (e) { /* le navigateur l'ouvre lui-même */ } } });
  tfDate.addEventListener('change', () => {
    let v = tfDate.value.trim();
    if (!dateNative) { const m = v.match(/^(\d{1,2})[\/.\-\s]?(\d{1,2})[\/.\-\s]?(\d{2}|\d{4})$/); if (!m) return; v = `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; }
    changerDate(v);
  });
  fiche.querySelector('.tab-rapides').addEventListener('click', (e) => {
    const b = e.target.closest('[data-j]'); const t = tabCourant(); if (!b || !t) return;
    const j = b.dataset.j, d = new Date((j === 'auj' || j === 'hier' ? Api.today() : jourIso(t.date)) + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + (j === 'auj' ? 0 : j === 'hier' ? -1 : +j));
    changerDate(d.toISOString().slice(0, 10));
  });
  fiche.querySelector('#tf-voir').addEventListener('change', (e) => {
    const t = tabCourant(); if (!t) return;
    t.masque = !e.target.checked; renderTableaux(); enregistrerTableaux();
  });
  fiche.querySelector('#tf-suppr').addEventListener('click', async () => {
    const t = tabCourant(); if (!t || !confirm('Retirer ce tableau du site ?')) return;
    tabs = tabs.filter((x) => x !== t); fermerFiche();
    try { await Api.saveInfos({ tableaux: JSON.stringify(tabs) }); renderTableaux(); note('tab-status', 'Tableau retiré du site.', 'ok'); }
    catch (err) { note('tab-status', "Le retrait a échoué : " + (err.message || err), 'err'); }
  });
  // Ajout direct depuis le téléphone (ou l'ordinateur) : en ligne tout de suite, daté d'aujourd'hui
  // (ou de la date du nom s'il est en JJMMAA). Ces tableaux ne dépendent pas du Drive.
  const dateJJMMAA = (nom) => {
    const m = String(nom || '').trim().replace(/\.[a-z0-9]{2,5}$/i, '').match(/^(\d{2})(\d{2})(\d{2})$/);
    if (!m) return null;
    const d = new Date(Date.UTC(2000 + +m[3], +m[2] - 1, +m[1], 12));
    return d.getUTCDate() === +m[1] && d.getUTCMonth() === +m[2] - 1 ? d.toISOString() : null;
  };
  $('tab-file').addEventListener('change', async () => {
    const fichiers = [...$('tab-file').files];
    $('tab-file').value = '';
    if (!fichiers.length) return;
    const N = fichiers.length;
    let n = 0;
    try {
      for (const f of fichiers) {
        n++;
        progres(`Envoi du tableau ${n} sur ${N}…`, n - 1, N);
        const url = await Api.uploadPhoto(f, 1600, (e) => progres(e === 'conversion' ? `Conversion de la photo ${n} sur ${N}…` : `Envoi du tableau ${n} sur ${N}…`, n - 1, N));
        const maintenant = new Date().toISOString();
        const aujourdhui = Api.today() + 'T12:00:00Z';
        tabs.push({ id: 'appareil-' + Date.now() + '-' + n, url, depot: maintenant, date: dateJJMMAA(f.name) || aujourdhui, masque: false, source: 'appareil' });
      }
      tabs.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      await Api.saveInfos({ tableaux: JSON.stringify(tabs) });
      renderTableaux();
      $('tab-liste').scrollTop = 0;
      const fin = `${N > 1 ? N + ' tableaux ajoutés' : 'Tableau ajouté'} et en ligne sur l'accueil ✓. Touchez-le dans la planche pour changer sa date.`;
      note('tab-status', fin, 'ok'); progresFin(fin);
    } catch (err) {
      console.error(err);
      const m = `L'envoi du tableau ${n} sur ${N} a échoué : ` + (err.message || err);
      note('tab-status', m, 'err'); progresFin(m, false);
    }
  });
  $('tab-sync').addEventListener('click', async () => {
    $('tab-sync').disabled = true;
    note('tab-status', 'Récupération des photos du dossier TABLEAUX…', 'ok');
    try {
      const r = await Api.recupererTableaux();
      showTableaux(await Api.infos());
      note('tab-status', r && r.ajoutes != null ? `C'est à jour : ${r.ajoutes} nouveau${r.ajoutes > 1 ? 'x' : ''} tableau${r.ajoutes > 1 ? 'x' : ''}${r.retires ? `, ${r.retires} retiré${r.retires > 1 ? 's' : ''}` : ''}${r.refuses ? `, ${r.refuses} photo${r.refuses > 1 ? 's' : ''} refusée${r.refuses > 1 ? 's' : ''} (voir en rouge)` : ''}.` : 'C\'est à jour.', r && r.refuses ? 'err' : 'ok');
    } catch (err) {
      console.error(err);
      note('tab-status', 'La récupération a échoué : ' + (err.message || err), 'err');
    }
    $('tab-sync').disabled = false;
  });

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
          <label for="aj-${k}">Soirée (fond du panneau, page Soirées)</label>
          <select class="inp" id="aj-${k}" data-ajour>
            <option value="">— Aucune —</option>
            ${[['4', 'Jeudi'], ['5', 'Vendredi'], ['6', 'Samedi']].map(([v, n]) => `<option value="${v}"${String(a.jour || '') === v ? ' selected' : ''}>${n}</option>`).join('')}
          </select>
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
  $('affiches').addEventListener('change', (e) => {
    if (!e.target.hasAttribute('data-ajour')) return;
    affs[+e.target.closest('[data-k]').dataset.k].jour = e.target.value;
    note('affiche-status', 'Pensez à appuyer sur « Enregistrer les affiches ».', 'ok');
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
  $('affiche-pick').addEventListener('click', () => ouvrirChoixPhoto($('affiche-file'), (url) => {
    affs.push({ url, fin: defaultFin() });
    renderAffiches();
    note('affiche-status', 'Affiche ajoutée : vérifiez la date puis appuyez sur « Enregistrer les affiches ».', 'ok');
  }));
  $('affiche-file').addEventListener('change', async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    note('affiche-status', 'Envoi en cours…', 'ok');
    try {
      for (const f of files) affs.push({ url: await Api.uploadPhoto(f, 1400), fin: defaultFin() });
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
    const tel = $('i-tel').value.trim(), wa = $('i-wa').value.trim(), profWa = $('i-prof-wa').value.trim();
    const bad = [tel, wa, profWa].find(badNum);
    if (bad) return note('infos-status', `Numéro mal écrit : « ${bad} ».`, 'err');
    const lienSoirees = $('i-resa-soirees').value.trim();
    if (lienSoirees && !/^https:\/\/\S+$/.test(lienSoirees)) return note('infos-status', "Le lien d'inscription doit commencer par https://", 'err');
    const avNote = $('av-note').value.trim().replace('.', ',');
    if (avNote && !/^[1-5](,\d)?$/.test(avNote)) return note('infos-status', 'Note Google : un nombre entre 1 et 5, par exemple 4,8.', 'err');
    note('infos-status', 'Enregistrement et traduction en anglais…', 'ok');
    const o = infosCache || {};
    const obj = { horaires: readHoraires(), message: $('i-message').value.trim(), telephone: tel, whatsapp: wa,
      happy_hour: $('i-happy').value.trim(), cocktail_moment: $('i-moment').value,
      priv_capacite: $('i-cap').value.trim(), priv_formules: $('i-form').value.trim(), resa_soirees_url: lienSoirees,
      prof_jeudi_nom: $('i-prof-nom').value.trim(), prof_jeudi_whatsapp: profWa,
      avis_note: avNote, avis_nombre: $('av-nb').value.trim(), avis: await readAvis(o) };
    obj.message_en = await autoEn(obj.message, $('i-message-en').value, o.message, o.message_en);
    obj.happy_hour_en = await autoEn(obj.happy_hour, $('i-happy-en').value, o.happy_hour, o.happy_hour_en);
    obj.priv_formules_en = await autoEn(obj.priv_formules, $('i-form-en').value, o.priv_formules, o.priv_formules_en);
    $('i-message-en').value = obj.message_en;
    $('i-happy-en').value = obj.happy_hour_en;
    $('i-form-en').value = obj.priv_formules_en;
    try {
      await Api.saveInfos(obj);
      infosCache = obj;
      note('infos-status', 'Infos enregistrées : elles sont à jour sur le site.', 'ok');
    } catch (err) {
      console.error(err);
      note('infos-status', "L'enregistrement a échoué : " + (err.message || err), 'err');
    }
  });

  // ---------- Programme des soirées ----------
  // Une « soirée » (série) = nom + jour de la semaine + heure + description + liste de thèmes (infos.soirees_series).
  // Chaque date du site est une ligne de la table evenements, titrée « Nom · Thème ».
  const ev = { rows: [], del: [] };
  const pg = { series: [], serie: '', mois: '', lignes: [], suppr: [], edition: false };
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const MOIS_PG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const isoJ = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const jourSem = (j) => new Date(j + 'T12:00:00').getDay();
  const libJ = (j) => { const d = new Date(j + 'T12:00:00'); return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS_PG[d.getMonth()]}`; };
  const coupe = (t) => { t = String(t || ''); const k = t.indexOf(' · '); return k > 0 ? { nom: t.slice(0, k), theme: t.slice(k + 3) } : { nom: t, theme: '' }; };
  const serieCourante = () => pg.series.find((x) => x.nom === pg.serie);
  // Sons propres à une date : dernière ligne de la description, « 🎵 Afrobeats • Amapiano… ».
  const SONS = '\n🎵 ';
  const sonsDe = (d) => { const t = String(d || ''); const k = t.indexOf(SONS); return k >= 0 ? t.slice(k + SONS.length).trim() : ''; };
  const sansSons = (d) => { const t = String(d || ''); const k = t.indexOf(SONS); return k >= 0 ? t.slice(0, k) : t; };
  const avecSons = (desc, sons) => sansSons(desc).trim() + (String(sons || '').trim() ? SONS + String(sons).trim() : '');

  function chargerSeries() {
    let base = [];
    try { base = JSON.parse(infosCache.soirees_series || '[]'); } catch { base = []; }
    pg.series = Array.isArray(base) ? base.filter((x) => x && x.nom).map((x) => ({ nom: x.nom, jour: Number(x.jour) || 0, heure: x.heure || '21:00', desc: x.desc || '', themes: Array.isArray(x.themes) ? x.themes : [] })) : [];
    ev.rows.forEach((r) => {
      const c = coupe(r.titre);
      if (!c.nom) return;
      let S = pg.series.find((x) => x.nom === c.nom);
      if (!S) { S = { nom: c.nom, jour: jourSem(r.jour), heure: r.heure || '21:00', desc: sansSons(r.description), themes: [] }; pg.series.push(S); }
      if (c.theme && !S.themes.includes(c.theme)) S.themes.push(c.theme);
    });
    // Les samedis sont toujours proposés (heure et description modifiables).
    if (!pg.series.some((x) => x.nom === 'Les Samedis')) pg.series.push({ nom: 'Les Samedis', jour: 6, heure: '21:00', desc: '', themes: [] });
    // Ordre de la semaine : lundi → dimanche (jeudis, vendredis, samedis…).
    pg.series.sort((a, b) => ((a.jour + 6) % 7) - ((b.jour + 6) % 7));
  }
  function remplirSeries() {
    if (!pg.series.some((x) => x.nom === pg.serie)) pg.serie = pg.series.length ? pg.series[0].nom : '+';
    $('pg-serie').innerHTML = pg.series.map((x) => `<option value="${esc(x.nom)}">${esc(x.nom)}</option>`).join('') + '<option value="+">＋ Nouvelle soirée…</option>';
    $('pg-serie').value = pg.serie;
  }
  function remplirMois() {
    const t = new Date(Api.today() + 'T12:00:00');
    let opts = '';
    for (let k = 0; k < 7; k++) {
      const d = new Date(t.getFullYear(), t.getMonth() + k, 1), v = isoJ(d).slice(0, 7);
      opts += `<option value="${v}">${MOIS_PG[d.getMonth()].replace(/^./, (c) => c.toUpperCase())} ${d.getFullYear()}</option>`;
    }
    $('pg-mois').innerHTML = opts;
    if (!pg.mois) {
      const S = serieCourante(), proch = S && ev.rows.find((r) => coupe(r.titre).nom === S.nom);
      // Sinon : le mois du prochain jour de cette soirée (ex. plus de samedi ce mois-ci → mois suivant).
      const suiv = S ? new Date(t.getFullYear(), t.getMonth(), t.getDate() + ((S.jour - t.getDay() + 7) % 7)) : t;
      pg.mois = proch ? proch.jour.slice(0, 7) : isoJ(suiv).slice(0, 7);
    }
    if (![...$('pg-mois').options].some((o) => o.value === pg.mois)) pg.mois = $('pg-mois').options[0].value;
    $('pg-mois').value = pg.mois;
  }
  function charger() {
    const S = serieCourante();
    pg.lignes = []; pg.suppr = [];
    afficherForm(pg.serie === '+' ? 'nouvelle' : null);
    if (!S) { $('events').innerHTML = ''; $('pg-resume').innerHTML = ''; majBouton(); return; }
    const etat = etatMois(S.nom, pg.mois);
    const libEtat = { vide: 'Mois vide', brouillon: '📝 Brouillon : pas encore sur le site', publie: '✅ Publié : visible sur le site' }[etat];
    $('pg-resume').innerHTML = `<span>Chaque <b>${esc(JOURS[S.jour])}</b> à <b>${esc(String(S.heure).replace(':', 'h'))}</b></span>
      <div class="pg-etat-mois ${etat}"><span>${libEtat}</span>${etat === 'brouillon' ? '<button type="button" class="pg-publier" id="pg-publier">📢 Publier le mois</button>' : ''}${etat === 'publie' ? '<button type="button" class="pg-retirer" id="pg-retirer">↩ Retirer du site</button>' : ''}</div>
      <button type="button" class="pg-modif" id="pg-modif">✏️ Modifier le nom, le jour, l'heure ou la description</button>`;
    renderVue();
    const [a, m] = pg.mois.split('-').map(Number), auj = Api.today();
    const deja = ev.rows.filter((r) => coupe(r.titre).nom === S.nom && r.jour.slice(0, 7) === pg.mois);
    for (let d = 1; d <= new Date(a, m, 0).getDate(); d++) {
      const j = isoJ(new Date(a, m - 1, d));
      if (j < auj || jourSem(j) !== S.jour) continue;
      const r = deja.find((x) => x.jour === j);
      pg.lignes.push(r ? { date: j, theme: coupe(r.titre).theme, sons: sonsDe(r.description), actif: true, id: r.id, modif: false } : { date: j, theme: '', sons: '', actif: !deja.length, id: null, modif: !deja.length });
    }
    deja.filter((r) => !pg.lignes.some((l) => l.id === r.id)).forEach((r) => pg.lignes.push({ date: r.jour, theme: coupe(r.titre).theme, sons: sonsDe(r.description), actif: true, id: r.id, modif: false, exc: true }));
    pg.lignes.sort((x, y) => x.date.localeCompare(y.date));
    // Mois encore vide : proposer de reprendre les thèmes et les sons du mois précédent (même soirée).
    pg.precedent = [];
    if (!deja.length && pg.lignes.length) {
      const avant = isoJ(new Date(a, m - 2, 1)).slice(0, 7);
      // Historique (mois passés) + soirées à jour de l'éditeur, sans doublon ni date supprimée.
      const source = [...(pg.historique || []).filter((h) => !ev.rows.some((r) => r.id === h.id) && !ev.del.includes(h.id)), ...ev.rows];
      pg.precedent = source.filter((r) => coupe(r.titre).nom === S.nom && r.jour.slice(0, 7) === avant)
        .sort((x, y) => x.jour.localeCompare(y.jour));
      if (pg.precedent.length) {
        const nomMois = MOIS_PG[new Date(a, m - 2, 1).getMonth()];
        $('pg-resume').insertAdjacentHTML('beforeend', `<button type="button" class="pg-modif pg-reprendre" id="pg-reprendre">↻ Reprendre les thèmes et les sons de ${esc(nomMois)} (${pg.precedent.length} date${pg.precedent.length > 1 ? 's' : ''})</button>`);
      }
    }
    renderEvents();
  }
  // Recopie dans l'ordre : 1re date du mois ← 1re date du mois précédent, etc. Tout reste modifiable avant d'enregistrer.
  function reprendrePrecedent() {
    const S = serieCourante(); if (!S || !pg.precedent.length) return;
    const cibles = pg.lignes.filter((l) => !l.exc);
    cibles.forEach((l, i) => {
      const r = pg.precedent[i]; if (!r) return;
      l.theme = coupe(r.titre).theme; l.sons = sonsDe(r.description); l.actif = true; l.modif = true;
      if (l.theme && !S.themes.includes(l.theme)) S.themes.push(l.theme);
    });
    const n = Math.min(cibles.length, pg.precedent.length);
    renderEvents();
    const b = $('pg-reprendre'); if (b) b.remove();
    note('events-status', `${n} date${n > 1 ? 's' : ''} préremplie${n > 1 ? 's' : ''} avec les thèmes et les sons du mois précédent. Vérifiez, modifiez si besoin, puis « Enregistrer le programme ».`, 'ok');
  }
  // Vue d'ensemble : une ligne par soirée, une colonne par mois (6 mois) ; toucher une case ouvre ce mois.
  function renderVue() {
    const t = new Date(Api.today() + 'T12:00:00');
    const mois = Array.from({ length: 6 }, (_, k) => isoJ(new Date(t.getFullYear(), t.getMonth() + k, 1)).slice(0, 7));
    const court = (m) => MOIS_PG[Number(m.slice(5)) - 1].slice(0, 4) + '.';
    const ico = { vide: '·', brouillon: '📝', publie: '✅' };
    const nb = (nom, m) => ev.rows.filter((r) => coupe(r.titre).nom === nom && r.jour.slice(0, 7) === m).length;
    $('pg-vue').innerHTML = pg.series.length ? `<div class="pg-vue-box"><table class="pg-vue"><thead><tr><th></th>${mois.map((m) => `<th>${esc(court(m))}</th>`).join('')}</tr></thead><tbody>
      ${pg.series.map((S) => `<tr><th>${esc(S.nom.replace(/^Les /, ''))}</th>${mois.map((m) => {
        const e = etatMois(S.nom, m), n = nb(S.nom, m);
        const sel = S.nom === pg.serie && m === pg.mois ? ' sel' : '';
        return `<td><button type="button" class="pg-case ${e}${sel}" data-vs="${esc(S.nom)}" data-vm="${m}" aria-label="${esc(S.nom)}, ${esc(m)} : ${e === 'vide' ? 'vide' : e === 'publie' ? 'publié' : 'brouillon'}">${ico[e]}${n ? `<small>${n}</small>` : ''}</button></td>`;
      }).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="pg-vue-leg">✅ publié · 📝 brouillon (pas sur le site) · · vide — touchez une case pour l'ouvrir</p>` : '';
  }
  function majBouton() {
    const n = pg.lignes.filter((l) => l.actif).length;
    $('save-events').textContent = pg.serie === '+' ? 'Enregistrer le programme' : `Enregistrer le programme (${n} soirée${n > 1 ? 's' : ''})`;
    $('save-events').disabled = pg.serie === '+';
    $('pg-ajouter').hidden = pg.serie === '+';
  }
  function renderEvents() {
    const S = serieCourante();
    if (!S) { majBouton(); return; }
    $('events').innerHTML = pg.lignes.map((l, i) => {
      const connu = !l.theme || S.themes.includes(l.theme);
      const rr = l.id && ev.rows.find((x) => x.id === l.id);
      const etiq = (l.modif || (l.id && !l.actif)) ? '<span class="pg-etiq mod">à enregistrer</span>'
        : rr && l.actif ? (rr.publie !== false ? '<span class="pg-etiq ok">en ligne</span>' : '<span class="pg-etiq brouillon">brouillon</span>') : '';
      return `<div class="pg-ligne${l.actif ? '' : ' off'}${l.exc || !l.id && l.ajout ? ' nouv' : ''}" data-i="${i}">
        <div class="pg-haut"><span class="pg-jour">${esc(libJ(l.date))}${etiq}</span>
          <span class="pg-etat">${l.actif ? 'Soirée' : 'Pas de soirée'}<button type="button" class="pg-sw" data-sw role="switch" aria-checked="${l.actif}" aria-label="Soirée le ${esc(libJ(l.date))}"></button></span></div>
        <div class="pg-date"><label for="pg-d${i}">Changer la date :</label><input type="date" id="pg-d${i}" value="${esc(l.date)}" min="${Api.today()}" data-date></div>
        <div class="pg-theme">
          <label class="sr-only" for="pg-t${i}">Thème</label>
          <select class="inp" id="pg-t${i}" data-theme${l.actif ? '' : ' disabled'}>
            <option value="">— Sans thème —</option>
            ${S.themes.map((t) => `<option${t === l.theme ? ' selected' : ''}>${esc(t)}</option>`).join('')}
            ${!connu ? `<option selected>${esc(l.theme)}</option>` : ''}
            <option value="__libre">✏️ Écrire un autre thème…</option>
          </select>
          <input class="inp pg-libre" data-libre placeholder="Écrivez le thème puis validez" maxlength="60" hidden>
          <label class="pg-sons-l" for="pg-s${i}">🎵 Sons de la soirée (facultatif)</label>
          <input class="inp" id="pg-s${i}" data-sons value="${esc(l.sons || '')}" placeholder="Ex. : Afrobeats • Amapiano • R&B" maxlength="120"${l.actif ? '' : ' disabled'}>
        </div>
        ${l.exc || l.ajout ? '<button type="button" class="pg-suppr" data-suppr>Supprimer cette date</button>' : ''}
      </div>`;
    }).join('') || '<p style="color:var(--dim)">Plus aucune date ce mois-ci : choisissez un autre mois ou ajoutez une date.</p>';
    majBouton();
  }
  function afficherForm(mode) {
    $('pg-form').hidden = !mode;
    pg.edition = mode === 'edition';
    if (!mode) return;
    const S = serieCourante();
    $('pg-nom').value = pg.edition ? S.nom : '';
    $('pg-jour').value = String(pg.edition ? S.jour : 6);
    $('pg-heure').value = pg.edition ? S.heure : '21:00';
    $('pg-desc').value = pg.edition ? S.desc : '';
    $('pg-form-ok').textContent = pg.edition ? 'Enregistrer la soirée' : 'Créer cette soirée';
    $('pg-form-annuler').hidden = !pg.edition;
  }
  $('pg-vue').addEventListener('click', (e) => {
    const b = e.target.closest('[data-vs]'); if (!b) return;
    pg.serie = b.dataset.vs; pg.mois = b.dataset.vm;
    $('pg-serie').value = pg.serie; remplirMois(); $('pg-mois').value = pg.mois;
    charger();
    $('pg-resume').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('pg-serie').addEventListener('change', () => { pg.serie = $('pg-serie').value; pg.mois = ''; remplirMois(); charger(); });
  $('pg-mois').addEventListener('change', () => { pg.mois = $('pg-mois').value; charger(); });
  $('pg-resume').addEventListener('click', (e) => {
    if (e.target.id === 'pg-modif') { afficherForm('edition'); $('pg-nom').focus(); }
    if (e.target.id === 'pg-reprendre') reprendrePrecedent();
    if (e.target.id === 'pg-publier') publierMois(true);
    if (e.target.id === 'pg-retirer' && confirm('Retirer ce mois du site ? Il repassera en brouillon (rien n’est effacé).')) publierMois(false);
  });
  $('pg-form-annuler').addEventListener('click', () => afficherForm(null));
  $('events').addEventListener('click', (e) => {
    const L = e.target.closest('[data-i]'); if (!L) return;
    const i = +L.dataset.i, l = pg.lignes[i];
    if (e.target.closest('[data-sw]')) { l.actif = !l.actif; l.modif = true; renderEvents(); }
    if (e.target.closest('[data-suppr]')) { if (l.id) pg.suppr.push(l.id); pg.lignes.splice(i, 1); renderEvents(); }
  });
  $('events').addEventListener('change', (e) => {
    const L = e.target.closest('[data-i]'); if (!L) return;
    const l = pg.lignes[+L.dataset.i];
    if (e.target.matches('[data-date]') && e.target.value) {
      l.date = e.target.value; l.modif = true; pg.lignes.sort((x, y) => x.date.localeCompare(y.date)); renderEvents();
      note('events-status', `Date changée : ${libJ(l.date)}. Pensez à enregistrer.`, 'ok');
    }
    if (e.target.matches('[data-theme]')) {
      if (e.target.value === '__libre') { const inp = L.querySelector('[data-libre]'); inp.hidden = false; inp.focus(); }
      else { l.theme = e.target.value; l.modif = true; renderEvents(); }
    }
  });
  $('events').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-libre]')) { e.preventDefault(); e.target.blur(); } });
  $('events').addEventListener('input', (e) => {
    if (!e.target.matches('[data-sons]')) return;
    const l = pg.lignes[+e.target.closest('[data-i]').dataset.i];
    l.sons = e.target.value.replace(/\s*\n\s*/g, ' '); l.modif = true;
  });
  $('events').addEventListener('focusout', (e) => {
    if (!e.target.matches('[data-libre]')) return;
    const v = e.target.value.trim().replace(/\s*·\s*/g, ' - ');
    const l = pg.lignes[+e.target.closest('[data-i]').dataset.i], S = serieCourante();
    if (!v) { renderEvents(); return; }
    l.theme = v; l.modif = true;
    if (!S.themes.includes(v)) S.themes.push(v);
    renderEvents();
    note('events-status', `« ${v} » ajouté à la liste des thèmes. Pensez à enregistrer.`, 'ok');
  });
  $('pg-ajouter').addEventListener('click', () => {
    const auj = Api.today(), d1 = pg.mois + '-01';
    pg.lignes.push({ date: d1 < auj ? auj : d1, theme: '', actif: true, id: null, modif: true, ajout: true });
    renderEvents();
    note('events-status', 'Choisissez la date et le thème de la soirée exceptionnelle.', 'ok');
  });

  // Enregistre toutes les soirées à venir (avec traduction anglaise de ce qui a changé) et la liste des soirées/thèmes.
  async function sauverTout() {
    const orig = ev.orig || {};
    for (const r of ev.rows) {
      const o = orig[r.id] || {};
      r.titre_en = await autoEn(r.titre, r.titre_en, o.titre, o.titre_en);
      // Les sons (noms de styles) ne se traduisent pas : seule la description est traduite.
      r.description_en = avecSons(await autoEn(sansSons(r.description), sansSons(r.description_en), sansSons(o.description), sansSons(o.description_en)), sonsDe(r.description));
    }
    ev.rows.sort((a, b) => (a.jour + a.heure).localeCompare(b.jour + b.heure));
    const rows = ev.rows.map((r, i) => ({ id: r.id, jour: r.jour, heure: r.heure || '', titre: r.titre.trim(), description: (r.description || '').trim(),
      titre_en: r.titre_en || '', description_en: r.description_en || '', publie: r.publie !== false, ordre: i + 1 }));
    await Api.saveEvenements(rows, ev.del);
    ev.del = [];
    ev.orig = Object.fromEntries(ev.rows.map((r) => [r.id, { ...r }]));
    const series = JSON.stringify(pg.series);
    await Api.saveInfos({ soirees_series: series });
    infosCache.soirees_series = series;
  }
  // Reporte les lignes de l'écran dans la liste des soirées. Une date ajoutée suit l'état du mois
  // (mois déjà publié → publiée ; sinon brouillon, invisible sur le site jusqu'à « Publier le mois »).
  function appliquerLignes(S) {
    const dejaPublie = etatMois(S.nom, pg.mois) === 'publie';
    pg.suppr.forEach((id) => { ev.rows = ev.rows.filter((r) => r.id !== id); ev.del.push(id); });
    pg.suppr = [];
    pg.lignes.forEach((l) => {
      const titre = l.theme ? `${S.nom} · ${l.theme}` : S.nom;
      const r = l.id && ev.rows.find((x) => x.id === l.id);
      if (!l.actif) { if (r) { ev.rows = ev.rows.filter((x) => x.id !== r.id); ev.del.push(r.id); } return; }
      if (r) Object.assign(r, { jour: l.date, titre, heure: S.heure, description: avecSons(S.desc, l.sons) });
      else ev.rows.push({ id: newId(), jour: l.date, heure: S.heure, titre, description: avecSons(S.desc, l.sons), titre_en: '', description_en: '', publie: dejaPublie });
    });
  }
  // État d'un mois pour une soirée : 'vide', 'brouillon' (au moins une date non publiée) ou 'publie'.
  function etatMois(nom, mois) {
    const rs = ev.rows.filter((r) => coupe(r.titre).nom === nom && r.jour.slice(0, 7) === mois);
    if (!rs.length) return 'vide';
    return rs.every((r) => r.publie !== false) ? 'publie' : 'brouillon';
  }
  $('save-events').addEventListener('click', async () => {
    const S = serieCourante(); if (!S) return;
    const btn = $('save-events'); btn.disabled = true;
    note('events-status', 'Enregistrement et traduction en anglais…', 'ok');
    try {
      appliquerLignes(S);
      await sauverTout();
      charger();
      note('events-status', etatMois(S.nom, pg.mois) === 'publie' ? 'Programme enregistré : il est à jour sur le site.'
        : 'Programme enregistré en brouillon : il n’est pas encore sur le site. Touchez « 📢 Publier le mois » quand il est prêt.', 'ok');
    } catch (err) {
      console.error(err);
      note('events-status', "L'enregistrement a échoué : " + (err.message || err), 'err');
    }
    btn.disabled = false;
  });
  // Publier / retirer du site toutes les dates de la soirée pour le mois choisi (en enregistrant d'abord l'écran).
  async function publierMois(publier) {
    const S = serieCourante(); if (!S) return;
    note('events-status', publier ? 'Publication du mois…' : 'Retrait du site…', 'ok');
    try {
      appliquerLignes(S);
      ev.rows.filter((r) => coupe(r.titre).nom === S.nom && r.jour.slice(0, 7) === pg.mois).forEach((r) => { r.publie = publier; });
      await sauverTout();
      charger();
      note('events-status', publier ? '📢 Mois publié : ses dates sont sur le site, avec les autres soirées.' : 'Mois retiré du site : il est de nouveau en brouillon.', 'ok');
    } catch (err) {
      console.error(err);
      note('events-status', "L'opération a échoué : " + (err.message || err), 'err');
    }
  }
  $('pg-form-ok').addEventListener('click', async () => {
    const nom = $('pg-nom').value.trim().replace(/\s*·\s*/g, ' - ');
    if (!nom) return note('events-status', 'Donnez un nom à la soirée.', 'err');
    const autre = pg.series.find((x) => x.nom === nom);
    const val = { nom, jour: +$('pg-jour').value, heure: $('pg-heure').value || '21:00', desc: $('pg-desc').value.trim() };
    try {
      if (pg.edition) {
        const S = serieCourante();
        if (autre && autre !== S) return note('events-status', 'Une autre soirée porte déjà ce nom.', 'err');
        note('events-status', 'Enregistrement de la soirée et de toutes ses dates…', 'ok');
        ev.rows.forEach((r) => {
          const c = coupe(r.titre);
          if (c.nom !== S.nom) return;
          r.titre = c.theme ? `${val.nom} · ${c.theme}` : val.nom; r.heure = val.heure; r.description = avecSons(val.desc, sonsDe(r.description));
        });
        Object.assign(S, val);
        pg.serie = S.nom;
        await sauverTout();
        note('events-status', 'Soirée enregistrée : toutes ses dates sont à jour sur le site.', 'ok');
      } else {
        if (autre) return note('events-status', 'Cette soirée existe déjà : choisissez-la dans la liste.', 'err');
        pg.series.push({ ...val, themes: [] });
        pg.serie = nom;
        const series = JSON.stringify(pg.series);
        await Api.saveInfos({ soirees_series: series });
        infosCache.soirees_series = series;
        note('events-status', `« ${nom} » créée : choisissez ses dates et ses thèmes, puis enregistrez.`, 'ok');
      }
      remplirSeries(); pg.mois = ''; remplirMois(); charger();
    } catch (err) {
      console.error(err);
      note('events-status', "L'enregistrement a échoué : " + (err.message || err), 'err');
    }
  });
  function initProgramme() {
    chargerSeries(); remplirSeries(); remplirMois(); charger();
    Api.evenements({ toutes: true, brouillons: true }).then((h) => { pg.historique = h; if (!pg.lignes.some((l) => l.modif && l.theme)) charger(); }).catch(() => {});
  }

  // ---------- Réservations privées ----------
  const resa = { rows: [], vue: 'avenir', open: null };
  const ETATS = { attente: 'En attente', confirmee: 'Confirmée', annulee: 'Annulée' };
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const hm = (x) => String(x || '').replace(':', 'h');
  const dateFr = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
    iso ? new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', opts) : '';
  const moisDe = (iso) => String(iso || '').slice(0, 7);
  const moisFr = (ym) => { const [y, m] = ym.split('-'); return `${MOIS[+m - 1]} ${y}`; };
  const intlTel = (n) => {
    let d = String(n || '').replace(/[^\d+]/g, '');
    if (!d) return '';
    if (d.startsWith('00')) d = '+' + d.slice(2);
    if (d.startsWith('0')) d = '+33' + d.slice(1);
    return d.startsWith('+') ? d : '+' + d;
  };

  function filtres() {
    const mois = $('resa-mois').value, st = $('resa-statut').value;
    return resa.rows.filter((r) => (!mois || moisDe(r.jour) === mois) && (!st || r.statut === st));
  }
  function dansVue(r) {
    const avenir = r.jour >= Api.today() && r.statut !== 'annulee';
    return resa.vue === 'avenir' ? avenir : !avenir;
  }
  function fillMois() {
    const cur = $('resa-mois').value;
    const set = new Set(resa.rows.map((r) => moisDe(r.jour)).filter(Boolean));
    set.add(moisDe(Api.today()));
    const list = [...set].sort().reverse();
    $('resa-mois').innerHTML = '<option value="">Tous les mois</option>'
      + list.map((m) => `<option value="${m}"${m === cur ? ' selected' : ''}>${esc(moisFr(m))}</option>`).join('');
  }
  function bilan() {
    const mois = $('resa-mois').value || moisDe(Api.today());
    const r = saved().filter((x) => moisDe(x.jour) === mois);
    const conf = r.filter((x) => x.statut === 'confirmee');
    const pers = conf.reduce((s, x) => s + (Number(x.personnes) || 0), 0);
    const att = r.filter((x) => x.statut === 'attente').length;
    const ann = r.filter((x) => x.statut === 'annulee').length;
    $('resa-bilan').innerHTML = `<div class="t">Bilan de ${esc(moisFr(mois))}</div>
      <div class="n"><b>${conf.length}</b> confirmée${conf.length > 1 ? 's' : ''}${pers ? ` · <b>${pers}</b> personne${pers > 1 ? 's' : ''}` : ''}
      · <b>${att}</b> en attente · <b>${ann}</b> annulée${ann > 1 ? 's' : ''}</div>`;
  }
  // Réservations actives (en attente ou confirmées) d'un même jour.
  const memeJour = (r) => resa.rows.filter((x) => !x._nouveau && x.id !== r.id && x.jour === r.jour && x.statut !== 'annulee');
  const saved = () => resa.rows.filter((x) => !x._nouveau);

  // E-mails automatiques déjà partis vers le client.
  function suiviEmails(r) {
    if (!r.email) return '';
    const e = [r.recu_envoye && 'demande reçue', r.confirme_envoye && 'confirmation', r.rappel_envoye && 'rappel de la veille'].filter(Boolean);
    return `<small class="resa-mails">${e.length ? '✉ Envoyé au client : ' + e.join(', ') : '✉ Le client recevra la confirmation par e-mail dès que la réservation est « Confirmée », puis un rappel la veille.'}</small>`;
  }
  function carte(r) {
    const tel = intlTel(r.telephone);
    const conflit = r.statut !== 'annulee' && memeJour(r).length;
    const opt = (v) => `<option value="${v}"${v === r.statut ? ' selected' : ''}>${ETATS[v]}</option>`;
    return `<details class="resa ${esc(r.statut)}" data-rid="${esc(r.id)}"${resa.open === r.id ? ' open' : ''}>
      <summary>
        <span class="rd">${esc(dateFr(r.jour) || 'Sans date')}</span>
        <span class="ri">${esc(hm(r.debut))} – ${esc(hm(r.fin))}${r.client ? ' · ' + esc(r.client) : ''}${r.personnes ? ` · ${esc(r.personnes)} pers.` : ''}${r.evenement ? ' · ' + esc(r.evenement) : ''}</span>
        <span class="badge ${esc(r.statut)}">${ETATS[r.statut] || ''}</span>
        ${r.source === 'site' ? `<span class="web">${r.statut === 'attente' ? '● Nouvelle demande' : 'Demande'} en ligne${r.cree_le ? ' · reçue le ' + esc(new Date(r.cree_le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })) : ''}</span>` : ''}
        ${conflit ? '<span class="warn">⚠ Autre réservation ce jour-là</span>' : ''}
      </summary>
      <div class="resa-form">
        <div class="field"><label for="rj-${r.id}">Date</label><input class="inp" type="date" id="rj-${r.id}" data-r="jour" value="${esc(r.jour)}"></div>
        <div class="duo">
          <div class="field"><label for="rdb-${r.id}">Début</label><input class="inp" type="time" id="rdb-${r.id}" data-r="debut" value="${esc(r.debut)}"></div>
          <div class="field"><label for="rf-${r.id}">Fin</label><input class="inp" type="time" id="rf-${r.id}" data-r="fin" value="${esc(r.fin)}"></div>
        </div>
        <div class="field"><label for="rc-${r.id}">Nom du client</label><input class="inp" id="rc-${r.id}" data-r="client" value="${esc(r.client)}" autocomplete="off"></div>
        <div class="duo">
          <div class="field"><label for="rt-${r.id}">Téléphone</label><input class="inp" type="tel" inputmode="tel" id="rt-${r.id}" data-r="telephone" value="${esc(r.telephone)}" autocomplete="off"></div>
          <div class="field"><label for="rp-${r.id}">Personnes</label><input class="inp" type="number" min="1" inputmode="numeric" id="rp-${r.id}" data-r="personnes" value="${esc(r.personnes ?? '')}"></div>
        </div>
        <div class="field"><label for="re-${r.id}">E-mail du client (facultatif)</label><input class="inp" type="email" inputmode="email" id="re-${r.id}" data-r="email" value="${esc(r.email || '')}" placeholder="Pour l'e-mail de confirmation et le rappel" autocomplete="off"></div>
        ${suiviEmails(r)}
        <div class="field"><label for="ro-${r.id}">Occasion</label><input class="inp" id="ro-${r.id}" data-r="evenement" value="${esc(r.evenement || '')}" placeholder="Ex. : anniversaire" autocomplete="off"></div>
        <div class="field"><label for="rn-${r.id}">Note</label><textarea class="inp" id="rn-${r.id}" data-r="note" placeholder="Ex. : anniversaire, gâteau prévu, acompte reçu…">${esc(r.note)}</textarea></div>
        <div class="field"><label for="rs-${r.id}">État</label><select class="inp" id="rs-${r.id}" data-r="statut">${opt('attente')}${opt('confirmee')}${opt('annulee')}</select></div>
        ${tel ? `<div class="duo"><a class="btn" href="tel:${esc(tel)}">Appeler</a><a class="btn" href="https://wa.me/${esc(tel.slice(1))}" target="_blank" rel="noopener">WhatsApp</a></div>` : ''}
        <div class="duo">
          <button class="btn gold" type="button" data-rsave>Enregistrer</button>
          <button class="btn" type="button" data-rdel>Supprimer</button>
        </div>
      </div>
    </details>`;
  }
  function renderResa() {
    const nouvelles = saved().filter((r) => r.source === 'site' && r.statut === 'attente').length;
    const tab = document.querySelector('[data-panel="resa"]');
    tab.textContent = nouvelles ? `Résas (${nouvelles})` : 'Résas';
    tab.classList.toggle('alert', !!nouvelles);
    fillMois();
    bilan();
    const list = filtres().filter(dansVue);
    if (resa.vue === 'historique') list.reverse();
    $('resa-list').innerHTML = list.length ? list.map(carte).join('')
      : `<p style="color:var(--dim)">${resa.vue === 'avenir' ? 'Aucune réservation à venir.' : 'Aucune réservation dans l\'historique.'}</p>`;
  }
  $('resa-vue').addEventListener('click', (e) => {
    const b = e.target.closest('[data-vue]');
    if (!b) return;
    resa.vue = b.dataset.vue;
    $('resa-vue').querySelectorAll('[data-vue]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    renderResa();
  });
  $('resa-mois').addEventListener('change', renderResa);
  $('resa-statut').addEventListener('change', renderResa);
  $('resa-list').addEventListener('toggle', (e) => {
    if (e.target.matches('details.resa') && e.target.open) resa.open = e.target.dataset.rid;
  }, true);

  function lire(card) {
    const row = { ...resa.rows.find((x) => x.id === card.dataset.rid), id: card.dataset.rid };
    delete row._nouveau;
    card.querySelectorAll('[data-r]').forEach((el) => { row[el.dataset.r] = el.value.trim(); });
    row.personnes = row.personnes ? Math.max(1, parseInt(row.personnes, 10) || 0) : null;
    row.email = (row.email || '').toLowerCase();
    return row;
  }
  $('resa-list').addEventListener('click', async (e) => {
    const card = e.target.closest('[data-rid]');
    if (!card) return;
    if (e.target.closest('[data-rsave]')) {
      const row = lire(card);
      if (!row.jour) return note('resa-status', 'Indiquez la date de la réservation.', 'err');
      if (row.email && !/^[^@\s<>"]+@[^@\s<>"]+\.[a-z]{2,}$/i.test(row.email)) return note('resa-status', "L'e-mail du client n'est pas valide (ou laissez-le vide).", 'err');
      if (row.statut !== 'annulee') {
        const autres = memeJour(row);
        if (autres.length && !confirm(`Attention : il y a déjà ${autres.length > 1 ? autres.length + ' réservations' : 'une réservation'} le ${dateFr(row.jour, { weekday: 'long', day: 'numeric', month: 'long' })} (${autres.map((x) => (x.client || 'sans nom') + ', ' + ETATS[x.statut].toLowerCase()).join(' ; ')}). Enregistrer quand même ?`)) return;
      }
      try {
        // Les cases d'envoi sont gérées par la base uniquement (évite un double e-mail).
        const { cree_le, notifie, recu_envoye, confirme_envoye, rappel_envoye, ...data } = row;
        await Api.saveReservation(data);
        resa.rows = await Api.reservations();
        resa.open = null;
        renderResa();
        note('resa-status', row.statut === 'confirmee'
          ? `Réservation confirmée : le site affiche « Établissement réservé » le ${dateFr(row.jour, { weekday: 'long', day: 'numeric', month: 'long' })}.${row.email ? ' Le client reçoit la confirmation par e-mail.' : ''}`
          : 'Réservation enregistrée.', 'ok');
      } catch (err) {
        console.error(err);
        note('resa-status', "L'enregistrement a échoué : " + (err.message || err), 'err');
      }
    } else if (e.target.closest('[data-rdel]')) {
      const r = resa.rows.find((x) => x.id === card.dataset.rid);
      if (r._nouveau) { resa.rows = resa.rows.filter((x) => x !== r); return renderResa(); }
      if (!confirm(`Supprimer définitivement la réservation du ${dateFr(r.jour, { weekday: 'long', day: 'numeric', month: 'long' })}${r.client ? ' (' + r.client + ')' : ''} ?\nPour garder une trace, choisissez plutôt l'état « Annulée ».`)) return;
      try {
        await Api.deleteReservation(r.id);
        resa.rows = resa.rows.filter((x) => x.id !== r.id);
        renderResa();
        note('resa-status', 'Réservation supprimée.', 'ok');
      } catch (err) {
        console.error(err);
        note('resa-status', 'La suppression a échoué : ' + (err.message || err), 'err');
      }
    }
  });
  $('resa-add').addEventListener('click', () => {
    if (resa.vue !== 'avenir') $('resa-vue').querySelector('[data-vue="avenir"]').click();
    $('resa-mois').value = '';
    $('resa-statut').value = '';
    const r = { id: newId(), jour: Api.today(), debut: '18:00', fin: '01:00', client: '', telephone: '', email: '', personnes: null, evenement: '', note: '', statut: 'attente', _nouveau: true };
    // La nouvelle fiche n'est enregistrée qu'au clic sur « Enregistrer ».
    resa.rows.push(r);
    resa.open = r.id;
    renderResa();
    const card = $('resa-list').querySelector(`[data-rid="${r.id}"]`);
    if (card) { card.scrollIntoView({ block: 'center' }); card.querySelector('[data-r="jour"]').focus(); }
  });

  $('resa-export').addEventListener('click', () => {
    const rows = filtres().filter((x) => !x._nouveau).sort((a, b) => (a.jour + a.debut).localeCompare(b.jour + b.debut));
    if (!rows.length) return note('resa-status', 'Aucune réservation à exporter avec ces filtres.', 'err');
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [['Date', 'Début', 'Fin', 'Client', 'Téléphone', 'E-mail', 'Personnes', 'Occasion', 'État', 'Origine', 'Note', 'Créée le']]
      .concat(rows.map((r) => [r.jour, r.debut, r.fin, r.client, r.telephone, r.email || '', r.personnes ?? '', r.evenement || '', ETATS[r.statut] || r.statut,
        r.source === 'site' ? 'Demande en ligne' : 'Gérant', r.note,
        r.cree_le ? new Date(r.cree_le).toLocaleString('fr-FR') : '']));
    const csv = '﻿' + lines.map((l) => l.map(cell).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `reservations-perroquet-${$('resa-mois').value || 'toutes'}.csv`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    note('resa-status', `${rows.length} réservation${rows.length > 1 ? 's' : ''} exportée${rows.length > 1 ? 's' : ''}. Le fichier s'ouvre dans Excel ou Google Sheets.`, 'ok');
  });

  // ---------- Sauvegarde complète ----------
  $('backup').addEventListener('click', async () => {
    note('backup-status', 'Préparation de la sauvegarde…', 'ok');
    try {
      const [produits, cocktails, infos, evenements, reservations, reglages] = await Promise.all([
        Api.produits(), Api.cocktails(), Api.infos(), Api.evenements({ toutes: true, brouillons: true }),
        Api.reservations().catch(() => []), Api.reglages().catch(() => ({}))]);
      const data = { site: 'leperroquet-macon.fr', date: new Date().toISOString(), produits, cocktails, infos, evenements, reservations, reglages };
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      a.download = `sauvegarde-perroquet-${Api.today()}.json`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      const n = (x, mot) => `${x} ${mot}${x > 1 ? 's' : ''}`;
      note('backup-status', `Sauvegarde téléchargée : ${n(produits.length, 'produit')}, ${n(cocktails.length, 'cocktail')}, ${n(evenements.length, 'soirée')}, ${n(reservations.length, 'réservation')}.`, 'ok');
    } catch (err) {
      console.error(err);
      note('backup-status', 'La sauvegarde a échoué : ' + (err.message || err), 'err');
    }
  });

  Stats.init();

  // ---------- Connexion ----------
  async function start() {
    $('login').hidden = true;
    $('app').hidden = false;
    $('savebar').hidden = false;
    setDirty(false);
    status('Chargement…', '');
    try {
      [state.produits, state.cocktails] = await Promise.all([Api.produits(), Api.cocktails()]);
      state.origC = Object.fromEntries(state.cocktails.map((c) => [c.id, { d: c.description, e: c.description_en }]));
      try { state.badges = JSON.parse((await Api.infos()).badges || '{}') || {}; } catch (e) { state.badges = {}; }
      const r = await Api.reglages();
      $('ssid').value = r.wifi_ssid || '';
      $('pwd').value = r.wifi_pwd || '';
      $('sec').value = r.wifi_sec || 'WPA';
      drawQr();
      const MAJ = "la mise à jour de la base (fichier maj-2) n'a peut-être pas été lancée.";
      try { showInfos(await Api.infos()); } catch (e) { console.error(e); showInfos({}); note('infos-status', 'Infos indisponibles : ' + MAJ, 'err'); }
      try { resa.rows = await Api.reservations(); renderResa(); } catch (e) { console.error(e); renderResa(); note('resa-status', "Réservations indisponibles : la mise à jour de la base (fichier maj-3) n'a peut-être pas été lancée.", 'err'); }
      try { ev.rows = await Api.evenements({ brouillons: true }); ev.orig = Object.fromEntries(ev.rows.map((r) => [r.id, { ...r }])); initProgramme(); } catch (e) { console.error(e); initProgramme(); note('events-status', 'Programme indisponible : ' + MAJ, 'err'); }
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

  $('site-link').addEventListener('click', (e) => {
    if (state.dirty && !confirm('Des modifications ne sont pas enregistrées. Retourner au site quand même ?')) e.preventDefault();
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
