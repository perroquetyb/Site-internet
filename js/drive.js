// Espace gérant : choisir des photos dans le Google Drive du bar (sélecteur officiel Google Picker).
// Le site ne voit que les photos choisies (droit « drive.file ») ; elles sont recopiées dans le stockage du site.
window.Drive = (() => {
  const C = window.PERROQUET_CONFIG || {};
  const pret = () => !!(C.googleClientId && C.googleApiKey && C.googleAppId);
  const charger = (src) => new Promise((ok, ko) => {
    if (document.querySelector(`script[src="${src}"]`)) { ok(); return; }
    const s = document.createElement('script');
    s.src = src; s.async = true; s.onload = () => ok(); s.onerror = () => ko(new Error('Google ne répond pas'));
    document.head.appendChild(s);
  });
  let jeton = null, expire = 0;

  async function outils() {
    await Promise.all([charger('https://apis.google.com/js/api.js'), charger('https://accounts.google.com/gsi/client')]);
    if (!window.google || !google.picker) await new Promise((ok) => gapi.load('picker', ok));
  }
  // Connexion au compte Google du bar (une fenêtre Google, la première fois).
  function connexion() {
    if (jeton && Date.now() < expire) return Promise.resolve(jeton);
    return new Promise((ok, ko) => {
      const client = google.accounts.oauth2.initTokenClient({
        client_id: C.googleClientId,
        scope: 'https://www.googleapis.com/auth/drive.file',
        callback: (r) => {
          if (r.error) { ko(new Error(r.error_description || r.error)); return; }
          jeton = r.access_token; expire = Date.now() + (Number(r.expires_in) || 3600) * 1000 - 60000;
          ok(jeton);
        },
        error_callback: (e) => ko(new Error(e && e.type === 'popup_closed' ? 'Connexion annulée' : 'Connexion Google impossible')),
      });
      client.requestAccessToken({ prompt: jeton ? '' : 'select_account', hint: C.googleCompte || '' });
    });
  }
  async function telecharger(doc, tk) {
    const r = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(doc.id)}?alt=media`, { headers: { Authorization: 'Bearer ' + tk } });
    if (!r.ok) throw new Error('Photo illisible : ' + (doc.name || doc.id));
    const b = await r.blob();
    return new File([b], doc.name || 'photo.jpg', { type: b.type || doc.mimeType || 'image/jpeg' });
  }

  // Ouvre le sélecteur ; renvoie la liste des photos choisies (File), vide si on ferme.
  async function choisir({ plusieurs = false, suivi = () => {} } = {}) {
    if (!pret()) throw new Error('Le Drive n’est pas encore relié au site');
    await outils();
    const tk = await connexion();
    const docs = await new Promise((ok) => {
      const vue = new google.picker.DocsView(google.picker.ViewId.DOCS_IMAGES).setIncludeFolders(true).setMode(google.picker.DocsViewMode.GRID);
      // Deuxième onglet : les dossiers et photos partagés avec ce compte (ex. dossier du bar partagé à un aidant).
      const partages = new google.picker.DocsView(google.picker.ViewId.DOCS_IMAGES).setIncludeFolders(true).setOwnedByMe(false).setMode(google.picker.DocsViewMode.GRID).setLabel('Partagés avec moi');
      let b = new google.picker.PickerBuilder()
        .addView(vue)
        .addView(partages)
        .setOAuthToken(tk).setDeveloperKey(C.googleApiKey).setAppId(C.googleAppId)
        .setLocale('fr').setTitle('Photos du Drive du Perroquet')
        .setCallback((d) => {
          if (d.action === google.picker.Action.PICKED) ok(d.docs || []);
          else if (d.action === google.picker.Action.CANCEL) ok([]);
        });
      if (plusieurs) b = b.enableFeature(google.picker.Feature.MULTISELECT_ENABLED);
      b.build().setVisible(true);
    });
    const fichiers = [];
    for (const [k, d] of docs.entries()) { suivi(k, docs.length, d.name || ''); fichiers.push(await telecharger(d, tk)); }
    return fichiers;
  }
  return { pret, choisir };
})();
