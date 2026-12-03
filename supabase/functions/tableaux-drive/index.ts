// Fonction Supabase « tableaux-drive » : copie sur le site les photos du dossier TABLEAUX du Drive du Perroquet.
// - Appelée chaque heure par la base (voir maj-13-tableaux.sql) et par le bouton « Récupérer maintenant » du gérant.
// - Lit le dossier avec un « compte robot » Google (compte de service) à qui le dossier est partagé en lecture seule.
// - Chaque nouvelle photo est réduite (1600 px), rangée dans le stockage « photos/tableaux/ », et ajoutée à
//   infos.tableaux avec la date de son nom (JJMMAA). Une photo mal nommée ou illisible est signalée dans
//   infos.tableaux_refuses. Une photo retirée du Drive disparaît du site.
// - Ce que le gérant a réglé (tableau caché, date corrigée) est conservé, ainsi que les tableaux qu'il a ajoutés
//   directement depuis son téléphone (source « appareil »).
// Secret nécessaire dans Supabase (Edge Functions > Secrets) : GOOGLE_SA_JSON = le fichier JSON de la clé du compte robot.
// Elle n'accepte aucun contenu de l'extérieur ; au plus une récupération par minute.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { Image } from 'https://deno.land/x/imagescript@1.3.0/mod.ts';

const DOSSIER = '1gCNj87HU3Xorz9JZgs4zSavYfEghYfAu';   // dossier TABLEAUX du Drive du Perroquet
const LARGEUR = 1600;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

type Tableau = { id: string; url: string; depot: string; date: string; masque?: boolean; manuel?: boolean; source?: string };
type Refus = { nom: string; raison: 'nom' | 'format' };

// Règle de nommage (décision de Johnny, 03/12/2026) : le nom de la photo, sans son extension, doit être
// exactement 6 chiffres collés JJMMAA (ex. 090526 = 9 mai 2026). Sinon la photo est refusée et signalée au gérant.
function dateDuNom(nom: string): string | null {
  const base = nom.trim().replace(/\.[a-z0-9]{2,5}$/i, '').trim();
  const m = base.match(/^(\d{2})(\d{2})(\d{2})$/);
  if (!m) return null;
  const j = +m[1], mo = +m[2], a = 2000 + +m[3];
  const d = new Date(Date.UTC(a, mo - 1, j, 12));
  if (d.getUTCFullYear() !== a || d.getUTCMonth() !== mo - 1 || d.getUTCDate() !== j) return null;   // ex. 310226 refusé
  return d.toISOString();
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
      // Tous les fichiers du dossier (PNG, JPEG, HEIC, WEBP… ou sans extension), sauf les sous-dossiers
      const q = encodeURIComponent(`'${DOSSIER}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`);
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
    const refus: Refus[] = [];
    for (const f of fichiers.filter((x) => !dejaLa.has(x.id))) {
      const date = dateDuNom(f.name);
      if (!date) { refus.push({ nom: f.name, raison: 'nom' }); continue; }
      try {
        const octets = await photoReduite(f, jeton);
        const chemin = `tableaux/${f.id}.jpg`;
        const { error } = await sb.storage.from('photos').upload(chemin, octets, { contentType: 'image/jpeg', upsert: true });
        if (error) throw new Error(error.message);
        const url = sb.storage.from('photos').getPublicUrl(chemin).data.publicUrl;
        liste.push({ id: f.id, url, depot: f.createdTime, date, masque: false });
        ajoutes++;
      } catch (e) { refus.push({ nom: f.name, raison: 'format' }); erreurs.push(`${f.name} : ${(e as Error).message}`); }
    }
    // Tableaux déjà là : si la photo a été renommée dans le Drive, sa date suit le nom (sauf date corrigée à la main)
    const parId = new Map(fichiers.map((f) => [f.id, f]));
    for (const t of liste) {
      const f = parId.get(t.id);
      if (f && !t.manuel) { const d = dateDuNom(f.name); if (d) t.date = d; }
    }
    // Photos retirées du Drive (les tableaux ajoutés depuis un téléphone, source « appareil », ne dépendent pas du Drive)
    const duDrive = (t: Tableau) => t.source !== 'appareil';
    const retirees = liste.filter((t) => duDrive(t) && !auDrive.has(t.id));
    if (retirees.length) await sb.storage.from('photos').remove(retirees.map((t) => `tableaux/${t.id}.jpg`));
    liste = liste.filter((t) => !duDrive(t) || auDrive.has(t.id)).sort((a, b) => String(b.date).localeCompare(String(a.date)));

    await sb.from('infos').upsert([
      { cle: 'tableaux', valeur: JSON.stringify(liste) },
      { cle: 'tableaux_derniere', valeur: new Date().toISOString() },
      { cle: 'tableaux_refuses', valeur: JSON.stringify(refus) },
    ]);
    return json({ ok: true, ajoutes, retires: retirees.length, total: liste.length, refuses: refus.length, erreurs });
  } catch (e) {
    return json({ erreur: (e as Error).message }, 500);
  }
});
