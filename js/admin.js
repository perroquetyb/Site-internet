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
      state.cocktails.push({ id: newId(), section: 'signatures', nom: '', classique: '', description: '', prix: null, photo_url: '', dispo: true, _open: true });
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
    $('panel-prix').hidden = b.dataset.panel !== 'prix';
    $('panel-wifi').hidden = b.dataset.panel !== 'wifi';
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
