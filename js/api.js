// Couche de données : Supabase si configuré, sinon mode démo (localStorage).
window.CATEGORIES = [
  { id: 'cafe', titre: 'Café', titreCarte: 'CAFÉ' },
  { id: 'sans-alcool', titre: 'Sans alcool', titreCarte: 'SANS ALCOOL' },
  { id: 'bieres', titre: 'Bières', titreCarte: 'BIÈRES' },
  { id: 'aperitifs', titre: 'Apéritifs', titreCarte: 'APÉRITIFS & LIQUEURS' },
  { id: 'spiritueux', titre: 'Spiritueux', titreCarte: 'SPIRITUEUX' },
  { id: 'vins', titre: 'Vins', titreCarte: 'VINS' }
];

window.SECTIONS = [
  { id: 'iles', titre: 'CLASSIQUES DES ÎLES', alcool: true },
  { id: 'tropicaux', titre: 'TROPICAUX & ENSOLEILLÉS', alcool: true },
  { id: 'sud', titre: 'SUD-AMÉRICAIN', alcool: true },
  { id: 'signatures', titre: 'SIGNATURES', alcool: true },
  { id: 'sans-alcool', titre: 'SANS ALCOOL', alcool: false }
];

window.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
));

window.formatPrix = (v) => (v === null || v === undefined || v === '')
  ? '—'
  : Number(v).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';

window.newId = () => (crypto.randomUUID ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
      const r = Math.random() * 16 | 0;
      return (ch === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    }));

window.Api = (() => {
  const cfg = window.PERROQUET_CONFIG || {};
  const live = !!(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);
  const sb = live ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;
  const LS = 'perroquet-demo-v1';
  const LS_AUTH = 'perroquet-demo-auth';

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* stockage indisponible */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* idem */ } }
  };

  function demo() {
    const s = store.get(LS);
    if (s) { try { return JSON.parse(s); } catch (e) { /* données corrompues */ } }
    return JSON.parse(JSON.stringify(window.PERROQUET_DEMO));
  }
  function saveDemo(d) { store.set(LS, JSON.stringify(d)); }

  const byOrdre = (a, b) => (a.ordre ?? 0) - (b.ordre ?? 0);
  const check = ({ data, error }) => { if (error) throw error; return data; };

  async function list(table) {
    if (!live) return demo()[table].slice().sort(byOrdre);
    return check(await sb.from(table).select('*').order('ordre'));
  }

  async function saveTable(table, rows, deletedIds) {
    rows = rows.map((r, i) => ({ ...r, ordre: i + 1 }));
    if (!live) {
      const d = demo();
      d[table] = rows;
      saveDemo(d);
      return;
    }
    if (deletedIds.length) check(await sb.from(table).delete().in('id', deletedIds));
    if (rows.length) check(await sb.from(table).upsert(rows));
  }

  async function reglages() {
    if (!live) return { ...window.PERROQUET_DEMO.reglages, ...Object.fromEntries(Object.entries(demo().reglages || {}).filter(([, v]) => v !== '')) };
    const rows = check(await sb.from('reglages').select('cle, valeur'));
    return Object.fromEntries(rows.map((r) => [r.cle, r.valeur]));
  }

  async function saveReglages(obj) {
    if (!live) { const d = demo(); d.reglages = { ...d.reglages, ...obj }; saveDemo(d); return; }
    check(await sb.from('reglages').upsert(Object.entries(obj).map(([cle, valeur]) => ({ cle, valeur }))));
  }

  // Infos pratiques (horaires, téléphone, happy hour…) : lisibles par tous.
  async function infos() {
    if (!live) return { ...(demo().infos || {}) };
    const rows = check(await sb.from('infos').select('cle, valeur'));
    return Object.fromEntries(rows.map((r) => [r.cle, r.valeur]));
  }
  async function saveInfos(obj) {
    if (!live) { const d = demo(); d.infos = { ...(d.infos || {}), ...obj }; saveDemo(d); return; }
    check(await sb.from('infos').upsert(Object.entries(obj).map(([cle, valeur]) => ({ cle, valeur: String(valeur ?? '') }))));
  }

  // Agenda : soirées à venir (aujourd'hui compris), par date.
  const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
  // brouillons : true seulement pour l'espace gérant ; le site public n'affiche que les dates publiées.
  async function evenements({ toutes = false, brouillons = false } = {}) {
    const sortE = (a, b) => (a.jour + a.heure).localeCompare(b.jour + b.heure);
    if (!live) return (demo().evenements || []).filter((e) => (toutes || e.jour >= today()) && (brouillons || e.publie !== false)).sort(sortE);
    let q = sb.from('evenements').select('*');
    if (!toutes) q = q.gte('jour', today());
    if (!brouillons) q = q.eq('publie', true);
    return check(await q.order('jour').order('heure'));
  }
  async function saveEvenements(rows, deletedIds) {
    if (!live) { const d = demo(); d.evenements = rows; saveDemo(d); return; }
    if (deletedIds.length) check(await sb.from('evenements').delete().in('id', deletedIds));
    if (rows.length) check(await sb.from('evenements').upsert(rows));
  }

  // Réservations privées. La liste complète (avec le client) n'est lisible que par le gérant connecté ;
  // le public ne reçoit que les créneaux confirmés (date + heures) via creneauxReserves().
  const sortR = (a, b) => (a.jour + a.debut).localeCompare(b.jour + b.debut);
  async function reservations() {
    if (!live) return (demo().reservations || []).slice().sort(sortR);
    return check(await sb.from('reservations').select('*').order('jour').order('debut'));
  }
  async function saveReservation(row) {
    if (!live) {
      const d = demo();
      d.reservations = (d.reservations || []).filter((r) => r.id !== row.id).concat([{ cree_le: new Date().toISOString(), ...row }]);
      saveDemo(d);
      return;
    }
    check(await sb.from('reservations').upsert(row));
  }
  async function deleteReservation(id) {
    if (!live) { const d = demo(); d.reservations = (d.reservations || []).filter((r) => r.id !== id); saveDemo(d); return; }
    check(await sb.from('reservations').delete().eq('id', id));
  }
  // Demande envoyée par un visiteur : crée une réservation « En attente » (le visiteur ne peut rien lire).
  async function demandePrivatisation(d) {
    if (!live) {
      const x = demo();
      x.reservations = (x.reservations || []).concat([{ id: newId(), jour: d.jour, debut: d.debut, fin: d.fin, client: d.client,
        telephone: d.telephone, email: d.email || '', langue: d.langue || 'fr', personnes: d.personnes, evenement: d.evenement, note: d.message, statut: 'attente', source: 'site',
        cree_le: new Date().toISOString() }]);
      saveDemo(x);
      return 'ok';
    }
    return check(await sb.rpc('demande_privatisation', { p_jour: d.jour, p_debut: d.debut, p_fin: d.fin, p_personnes: d.personnes,
      p_evenement: d.evenement, p_client: d.client, p_telephone: d.telephone, p_message: d.message, p_site: d.site || '',
      p_email: d.email || '', p_langue: d.langue || 'fr' }));
  }
  async function creneauxReserves() {
    const hier = new Date(today() + 'T12:00:00Z');
    hier.setUTCDate(hier.getUTCDate() - 1);
    const min = hier.toISOString().slice(0, 10);
    if (!live) return (demo().reservations || []).filter((r) => r.statut === 'confirmee' && r.jour >= min)
      .map(({ jour, debut, fin }) => ({ jour, debut, fin })).sort(sortR);
    return check(await sb.rpc('creneaux_reserves'));
  }

  // Traduction automatique français → anglais.
  //  1. Mémoire locale : un texte déjà traduit n'est jamais renvoyé au service (économise le quota).
  //  2. MyMemory (gratuit, 50 000 caractères par jour avec l'adresse du bar).
  //  3. Roue de secours : traducteur de Cloudflare (Workers AI, gratuit) via /api/traduire, sur le site en ligne.
  // Seuls des textes publics y sont envoyés. Renvoie '' en cas d'échec : le site affiche alors le français.
  const LS_TRAD = 'perroquet-traductions';
  const memTrad = () => { try { return JSON.parse(store.get(LS_TRAD) || '{}') || {}; } catch (e) { return {}; } };
  async function traduire(texte) {
    const fr = String(texte || '').trim();
    if (!fr) return '';
    const mem = memTrad();
    if (mem[fr]) return mem[fr];
    let en = await viaMyMemory(fr).catch(() => '');
    if (!en && live) en = await viaCloudflare(fr);
    if (en) {
      const m = memTrad(); m[fr] = en;
      const cles = Object.keys(m); if (cles.length > 400) cles.slice(0, cles.length - 400).forEach((k) => delete m[k]);
      store.set(LS_TRAD, JSON.stringify(m));
    }
    return en;
  }
  async function viaCloudflare(fr) {
    try {
      const r = await fetch('/api/traduire', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: fr.slice(0, 1000) }) });
      if (!r.ok) return '';
      const j = await r.json();
      return String((j && j.traduction) || '').trim();
    } catch (e) { return ''; }
  }
  async function viaMyMemory(fr) {
    // Le service accepte 500 caractères par appel : on découpe par phrases.
    const morceaux = fr.match(/[^.!?\n]+[.!?]*\s*|\n/g) || [fr];
    const paquets = [];
    let cur = '';
    for (const m of morceaux) {
      if ((cur + m).length > 450 && cur) { paquets.push(cur); cur = ''; }
      cur += m;
    }
    if (cur) paquets.push(cur);
    const out = [];
    for (const p of paquets) {
      if (!p.trim()) { out.push(p); continue; }
      // de= : e-mail du bar, qui fait passer le quota gratuit de MyMemory de 5 000 à 50 000 caractères par jour.
      const r = await fetch('https://api.mymemory.translated.net/get?langpair=fr|en&de=perroquet.yb%40gmail.com&q=' + encodeURIComponent(p.trim()));
      if (!r.ok) return '';
      const j = await r.json();
      const t = j && j.responseStatus === 200 && j.responseData ? String(j.responseData.translatedText || '') : '';
      if (!t || /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID/i.test(t)) return '';
      out.push(t + (/\s$/.test(p) ? ' ' : ''));
    }
    return out.join('').replace(/\s+\n/g, '\n').trim();
  }

  // Statistiques de visite (copie quotidienne de Cloudflare), lisibles par le gérant connecté.
  async function statsJours() {
    if (!live) return demo().stats || [];
    return check(await sb.from('stats_jour').select('*').order('jour'));
  }
  // Mur des tableaux : demande à la fonction Supabase de relire tout de suite le dossier TABLEAUX du Drive.
  async function recupererTableaux() {
    if (!live) return { ajoutes: 0, retires: 0, demo: true };
    const { data, error } = await sb.functions.invoke('tableaux-drive', { body: {} });
    if (error) throw error;
    if (data && data.erreur) throw new Error(data.erreur);
    return data;
  }
  async function actualiserStats() {
    if (!live) return;
    check(await sb.rpc('actualiser_stats'));
  }

  // Réduit la photo (1200 px max, JPEG) avant envoi.
  function compress(file, max = 1200) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * k);
        cv.height = Math.round(img.height * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        cv.toBlob((b) => b ? resolve(b) : reject(new Error('Image illisible')), 'image/jpeg', 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image illisible')); };
      img.src = url;
    });
  }

  // Photos d'iPhone (HEIC/HEIF) : Chrome et Android ne savent pas les lire → conversion en JPEG avant compression.
  const estHeic = (f) => /image\/hei[cf]/i.test(f.type || '') || /\.hei[cf]$/i.test(f.name || '');
  async function versJpeg(file) {
    if (!window.heic2any) {
      await new Promise((ok, ko) => {
        const sc = document.createElement('script');
        sc.src = 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js';
        sc.onload = ok; sc.onerror = () => ko(new Error('Conversion de la photo iPhone impossible'));
        document.head.appendChild(sc);
      });
    }
    // Jamais bloqué : au-delà de 2 minutes, on abandonne avec un message clair.
    const r = await Promise.race([
      window.heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 }),
      new Promise((_, ko) => setTimeout(() => ko(new Error('La conversion de la photo iPhone a pris trop de temps')), 120000)),
    ]);
    return Array.isArray(r) ? r[0] : r;
  }

  // etape(nom) est appelé pour suivre l'avancement : 'conversion' puis 'envoi'.
  async function uploadPhoto(file, max, etape = () => {}) {
    let blob;
    try { blob = await compress(file, max); }
    catch (e) {
      if (!estHeic(file)) throw e;
      etape('conversion');
      blob = await compress(await versJpeg(file), max);
    }
    etape('envoi');
    if (!live) {
      return new Promise((resolve) => {
        const fr = new FileReader();
        fr.onload = () => resolve(fr.result);
        fr.readAsDataURL(blob);
      });
    }
    const path = newId() + '.jpg';
    check(await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' }));
    return sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
  }

  async function session() {
    if (!live) return store.get(LS_AUTH) ? { demo: true } : null;
    return (await sb.auth.getSession()).data.session;
  }
  async function login(email, password) {
    if (!live) { store.set(LS_AUTH, '1'); return; }
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }
  async function logout() {
    if (!live) { store.del(LS_AUTH); return; }
    await sb.auth.signOut();
  }

  return {
    live,
    produits: () => list('produits'),
    cocktails: () => list('cocktails'),
    saveProduits: (rows, del) => saveTable('produits', rows, del),
    saveCocktails: (rows, del) => saveTable('cocktails', rows, del),
    reglages, saveReglages, infos, saveInfos, evenements, saveEvenements, today,
    reservations, saveReservation, deleteReservation, creneauxReserves, demandePrivatisation, traduire, statsJours, actualiserStats, recupererTableaux,
    uploadPhoto, session, login, logout
  };
})();
