// Fonction Supabase « tableaux-drive » : copie sur le site les photos du dossier TABLEAUX du Drive du Perroquet.
// - Appelée chaque heure par la base (voir maj-13-tableaux.sql) et par le bouton « Récupérer maintenant » du gérant.
// - Lit le dossier avec un « compte robot » Google (compte de service) à qui le dossier est partagé en lecture seule.
// - Chaque nouvelle photo est réduite (1600 px), rangée dans le stockage « photos/tableaux/ », et ajoutée à
//   infos.tableaux avec sa date de dépôt dans le Drive. Une photo retirée du Drive disparaît du site.
// - Ce que le gérant a réglé (tableau caché, date corrigée) est conservé.
// Secret nécessaire dans Supabase (Edge Functions > Secrets) : GOOGLE_SA_JSON = le fichier JSON de la clé du compte robot.
// Elle n'accepte aucun contenu de l'extérieur ; au plus une récupération par minute.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { Image } from 'https://deno.land/x/imagescript@1.3.0/mod.ts';

const DOSSIER = '1gCNj87HU3Xorz9JZgs4zSavYfEghYfAu';   // dossier TABLEAUX du Drive du Perroquet
const LARGEUR = 1600;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

type Tableau = { id: string; url: string; depot: string; date: string; masque?: boolean };

// Date écrite dans le nom de la photo (« Tableau du 9 janvier », « 9 mai 2026 », « 17/07 »…).
// Sans année : la dernière date de ce jour-là qui précède le dépôt. Sinon, la date de dépôt est gardée.
const MOIS: Record<string, number> = { janvier: 0, janv: 0, fevrier: 1, fevr: 1, fev: 1, mars: 2, avril: 3, avr: 3, mai: 4, juin: 5, juillet: 6, juil: 6,
  aout: 7, septembre: 8, sept: 8, octobre: 9, oct: 9, novembre: 10, nov: 10, decembre: 11, dec: 11 };
function dateDuNom(nom: string, depot: string): string | null {
  const s = nom.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  let j = 0, m = -1, a = 0;
  const t = s.match(/(\d{1,2})(?:er)?\s+([a-z]+)\.?(?:\s+(\d{4}|\d{2}))?/);
  if (t && MOIS[t[2]] !== undefined) { j = +t[1]; m = MOIS[t[2]]; a = t[3] ? +t[3] : 0; }
  else {
    const c = s.match(/(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?/);
    if (!c) return null;
    j = +c[1]; m = +c[2] - 1; a = c[3] ? +c[3] : 0;
  }
  if (j < 1 || j > 31 || m < 0 || m > 11) return null;
  if (a && a < 100) a += 2000;
  const ref = new Date(depot);
  if (!a) { a = ref.getUTCFullYear(); if (Date.UTC(a, m, j, 12) > ref.getTime() + 864e5) a--; }
  return new Date(Date.UTC(a, m, j, 12)).toISOString();
}

// Jeton d'accès Google à partir de la clé du compte de service (JWT signé RS256)
async function jetonGoogle(sa: { client_email: string; private_key: string }) {
  const b64url = (b: ArrayBuffer | string) => {
    const s = typeof b === 'string' ? b : String.fromCharCode(...new Uint8Array(b));
    return btoa(s).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  };
  const maintenant = Math.floor(Date.now() / 1000);
  const entete = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const corps = b64url(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/drive.readonly',
    aud: 'https://oauth2.googleapis.com/token', iat: maintenant, exp: maintenant + 3600 }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const cle = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', cle, new TextEncoder().encode(`${entete}.${corps}`));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${entete}.${corps}.${b64url(sig)}` }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error('Google refuse la clé du compte robot : ' + (j.error_description || j.error || r.status));
  return j.access_token as string;
}

// Photo réduite en JPEG : vignette Google en grand format, sinon le fichier d'origine réduit ici.
async function photoReduite(f: { id: string; thumbnailLink?: string }, jeton: string): Promise<Uint8Array> {
  const auth = { Authorization: `Bearer ${jeton}` };
  if (f.thumbnailLink) {
    try {
      const r = await fetch(f.thumbnailLink.replace(/=s\d+$/, `=s${LARGEUR}`), { headers: auth });
      if (r.ok && (r.headers.get('content-type') || '').startsWith('image/')) {
        const b = new Uint8Array(await r.arrayBuffer());
        if (b.length > 20000) return b;
      }
    } catch (_) { /* on passe au fichier d'origine */ }
  }
  const r = await fetch(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`, { headers: auth });
  if (!r.ok) throw new Error(`téléchargement ${f.id} : ${r.status}`);
  const img = await Image.decode(new Uint8Array(await r.arrayBuffer()));
  if (img.width > LARGEUR) img.resize(LARGEUR, Image.RESIZE_AUTO);
  return await img.encodeJPEG(82);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const brut = Deno.env.get('GOOGLE_SA_JSON');
  if (!brut) return json({ erreur: 'Secret GOOGLE_SA_JSON manquant (clé du compte robot Google).' }, 500);
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  // Garde-fou : une récupération par minute au plus.
  const { data: der } = await sb.from('infos').select('valeur').eq('cle', 'tableaux_derniere').maybeSingle();
  if (der?.valeur && Date.now() - Date.parse(der.valeur) < 60 * 1000) return json({ ok: true, ajoutes: 0, retires: 0, ignore: 'déjà fait il y a moins d\'une minute' });

  try {
    const jeton = await jetonGoogle(JSON.parse(brut));
    // Photos du dossier
    const fichiers: { id: string; name: string; createdTime: string; mimeType: string; thumbnailLink?: string }[] = [];
    let page = '';
    do {
      const q = encodeURIComponent(`'${DOSSIER}' in parents and trashed = false and mimeType contains 'image/'`);
      const r = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&pageSize=1000&fields=nextPageToken,files(id,name,createdTime,mimeType,thumbnailLink)${page ? '&pageToken=' + page : ''}`,
        { headers: { Authorization: `Bearer ${jeton}` } });
      const j = await r.json();
      if (!r.ok) throw new Error('lecture du dossier : ' + (j.error?.message || r.status));
      fichiers.push(...(j.files || []));
      page = j.nextPageToken || '';
    } while (page);

    // Liste actuelle du site
    const { data: cur } = await sb.from('infos').select('valeur').eq('cle', 'tableaux').maybeSingle();
    let liste: Tableau[] = [];
    try { liste = JSON.parse(cur?.valeur || '[]') || []; } catch (_) { liste = []; }
    const dejaLa = new Set(liste.map((t) => t.id));
    const auDrive = new Set(fichiers.map((f) => f.id));

    // Nouvelles photos
    let ajoutes = 0;
    const erreurs: string[] = [];
    for (const f of fichiers.filter((x) => !dejaLa.has(x.id))) {
      try {
        const octets = await photoReduite(f, jeton);
        const chemin = `tableaux/${f.id}.jpg`;
        const { error } = await sb.storage.from('photos').upload(chemin, octets, { contentType: 'image/jpeg', upsert: true });
        if (error) throw new Error(error.message);
        const url = sb.storage.from('photos').getPublicUrl(chemin).data.publicUrl;
        liste.push({ id: f.id, url, depot: f.createdTime, date: dateDuNom(f.name, f.createdTime) || f.createdTime, masque: false });
        ajoutes++;
      } catch (e) { erreurs.push(`${f.name} : ${(e as Error).message}`); }
    }
    // Tableaux déjà là dont la date n'a pas été corrigée par le gérant : date tirée du nom s'il y en a une
    const parId = new Map(fichiers.map((f) => [f.id, f]));
    for (const t of liste) {
      const f = parId.get(t.id);
      if (f && t.date === t.depot) { const d = dateDuNom(f.name, f.createdTime); if (d) t.date = d; }
    }
    // Photos retirées du Drive
    const retirees = liste.filter((t) => !auDrive.has(t.id));
    if (retirees.length) await sb.storage.from('photos').remove(retirees.map((t) => `tableaux/${t.id}.jpg`));
    liste = liste.filter((t) => auDrive.has(t.id)).sort((a, b) => String(b.date).localeCompare(String(a.date)));

    await sb.from('infos').upsert([
      { cle: 'tableaux', valeur: JSON.stringify(liste) },
      { cle: 'tableaux_derniere', valeur: new Date().toISOString() },
    ]);
    return json({ ok: true, ajoutes, retires: retirees.length, total: liste.length, erreurs });
  } catch (e) {
    return json({ erreur: (e as Error).message }, 500);
  }
});
