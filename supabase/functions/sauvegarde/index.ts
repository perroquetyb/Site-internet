// Fonction Supabase « sauvegarde » : chaque lundi matin, envoie au Gmail du bar une copie complète du site
// (carte, cocktails, infos, soirées, réservations, wifi) en pièce jointe, au même format que le bouton
// « Télécharger la sauvegarde » de l'espace gérant.
// Appelée par la base (voir maj-10-sauvegarde.sql). Elle n'accepte aucun contenu de l'extérieur et
// n'envoie qu'à l'adresse du bar ; au plus une sauvegarde toutes les 20 heures (pas d'envois en rafale).
// Secret nécessaire dans Supabase (Edge Functions > Secrets) : RESEND_API_KEY (déjà en place).
import { createClient } from 'npm:@supabase/supabase-js@2';

const EXPEDITEUR = 'Le Perroquet <contact@leperroquet-macon.fr>';
const DESTINATAIRE = 'perroquet.yb@gmail.com';
const TABLES = ['produits', 'cocktails', 'infos', 'evenements', 'reservations', 'reglages'];

const b64 = (texte: string) => {
  const octets = new TextEncoder().encode(texte);
  let bin = '';
  for (let i = 0; i < octets.length; i += 0x8000) bin += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  return btoa(bin);
};
const jourParis = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());

Deno.serve(async () => {
  const cle = Deno.env.get('RESEND_API_KEY');
  if (!cle) return new Response(JSON.stringify({ erreur: 'RESEND_API_KEY manquante' }), { status: 500 });
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  // Garde-fou : pas plus d'une sauvegarde toutes les 20 heures.
  const { data: der } = await sb.from('infos').select('valeur').eq('cle', 'sauvegarde_derniere').maybeSingle();
  if (der?.valeur && Date.now() - Date.parse(der.valeur) < 20 * 3600 * 1000) {
    return new Response(JSON.stringify({ ok: true, ignoree: 'déjà faite récemment' }), { headers: { 'Content-Type': 'application/json' } });
  }

  const data: Record<string, unknown> = { site: 'leperroquet-macon.fr', date: new Date().toISOString(), automatique: true };
  const compte: string[] = [];
  for (const t of TABLES) {
    const { data: rows, error } = await sb.from(t).select('*');
    if (error) return new Response(JSON.stringify({ erreur: `${t} : ${error.message}` }), { status: 500 });
    if (t === 'infos') data.infos = Object.fromEntries((rows || []).map((r: any) => [r.cle, r.valeur]));
    else if (t === 'reglages') data.reglages = Object.fromEntries((rows || []).map((r: any) => [r.cle, r.valeur]));
    else data[t] = rows || [];
    if (['produits', 'cocktails', 'evenements', 'reservations'].includes(t)) compte.push(`${(rows || []).length} ${t}`);
  }

  const jour = jourParis();
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#222;line-height:1.5">
    <p>Bonjour,</p>
    <p>Voici la <b>sauvegarde automatique</b> du site du Perroquet du ${jour} : ${compte.join(', ')}.</p>
    <p>Le fichier joint contient toute la carte, les infos, les soirées, les réservations et le wifi. Gardez ces e-mails :
    en cas de problème, ce fichier permet de tout remettre en place. Il contient les coordonnées des clients et le mot de passe wifi : ne le transférez pas.</p>
    <p style="color:#777;font-size:13px">E-mail envoyé automatiquement chaque lundi matin par le site leperroquet-macon.fr.</p></div>`;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: EXPEDITEUR, to: [DESTINATAIRE], subject: `Sauvegarde du site – ${jour}`, html,
      attachments: [{ filename: `sauvegarde-perroquet-${jour}.json`, content: b64(JSON.stringify(data, null, 2)) }],
    }),
  });
  if (!r.ok) return new Response(JSON.stringify({ erreur: 'Resend : ' + (await r.text()).slice(0, 300) }), { status: 502 });
  await sb.from('infos').upsert({ cle: 'sauvegarde_derniere', valeur: new Date().toISOString() });
  return new Response(JSON.stringify({ ok: true, envoye: compte }), { headers: { 'Content-Type': 'application/json' } });
});
