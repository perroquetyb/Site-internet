// Fonction Supabase « rapport-mensuel » : le 1er de chaque mois, envoie au Gmail du bar le bilan des visites
// du mois écoulé (visites, pages vues, comparaison, provenance, appareils, pays, demandes de privatisation).
// Appelée par la base (voir maj-12-rapport-mensuel.sql). Elle n'accepte aucun contenu de l'extérieur et
// n'envoie qu'à l'adresse du bar ; au plus un rapport tous les 20 jours (pas d'envois en rafale).
// Secret nécessaire dans Supabase (Edge Functions > Secrets) : RESEND_API_KEY (déjà en place).
import { createClient } from 'npm:@supabase/supabase-js@2';

const EXPEDITEUR = 'Le Perroquet <contact@leperroquet-macon.fr>';
const DESTINATAIRE = 'perroquet.yb@gmail.com';
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const PAGES: Record<string, string> = { '/': 'Accueil', '/boissons': 'Carte', '/cocktails': 'Carte (cocktails)', '/soirees': 'Soirées & cours',
  '/privatisation': 'Privatiser le bar', '/mentions-legales': 'Mentions légales', '/admin': 'Espace gérant', '/chevalet': 'Chevalet' };
const APPAREILS: Record<string, string> = { mobile: 'Téléphone', desktop: 'Ordinateur', tablet: 'Tablette' };
const source = (h: string) => {
  if (h === 'direct') return 'Accès direct (QR code, favori, adresse tapée)';
  if (/google\./.test(h)) return 'Google';
  if (/instagram\.com/.test(h)) return 'Instagram';
  if (/facebook\.com|fb\.com/.test(h)) return 'Facebook';
  if (/bing\.com/.test(h)) return 'Bing';
  if (/whatsapp/.test(h)) return 'WhatsApp';
  return h;
};
const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const fmt = (n: number) => Number(n).toLocaleString('fr-FR');
const iso = (d: Date) => d.toISOString().slice(0, 10);

type Ligne = { jour: string; visites: number; pages_vues: number; pages: Record<string, number>; sources: Record<string, number>; appareils: Record<string, number>; pays: Record<string, number> };
type Demande = { statut: string };

// Bornes d'un mois (a = année, m = 0..11)
const bornes = (a: number, m: number) => ({ debut: iso(new Date(Date.UTC(a, m, 1, 12))), fin: iso(new Date(Date.UTC(a, m + 1, 0, 12))) });
const total = (ls: Ligne[], k: 'visites' | 'pages_vues') => ls.reduce((s, l) => s + (Number(l[k]) || 0), 0);
function cumul(ls: Ligne[], k: 'pages' | 'sources' | 'appareils' | 'pays', nom: (x: string) => string) {
  const o: Record<string, number> = {};
  for (const l of ls) for (const [x, n] of Object.entries(l[k] || {})) { const c = nom(x); o[c] = (o[c] || 0) + Number(n || 0); }
  return Object.entries(o).sort((x, y) => y[1] - x[1]);
}
const variation = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : null);

// Construit l'e-mail. Exportée pour l'aperçu local.
export function construire(a: number, m: number, ls: Ligne[], avant: Ligne[], anDernier: Ligne[], demandes: Demande[]) {
  const titre = `${MOIS[m]} ${a}`;
  const v = total(ls, 'visites'), pv = total(ls, 'pages_vues');
  const vM = variation(v, total(avant, 'visites')), vA = variation(v, total(anDernier, 'visites'));
  const sources = cumul(ls, 'sources', source), pages = cumul(ls, 'pages', (k) => PAGES[k] || k);
  const appareils = cumul(ls, 'appareils', (k) => APPAREILS[k] || k), pays = cumul(ls, 'pays', (k) => k);
  // Jour de la semaine le plus fréquenté (moyenne par jour)
  const parJour: number[][] = [[], [], [], [], [], [], []];
  for (const l of ls) parJour[new Date(l.jour + 'T12:00:00Z').getUTCDay()].push(Number(l.visites) || 0);
  const moy = parJour.map((t) => (t.length ? t.reduce((s, x) => s + x, 0) / t.length : 0));
  const pic = moy.indexOf(Math.max(...moy));
  const meilleur = ls.reduce((b: Ligne | null, l) => (!b || l.visites > b.visites ? l : b), null);

  // Résumé en une phrase
  const morceaux: string[] = [];
  if (vM !== null) morceaux.push(`${vM >= 0 ? '+' : ''}${vM} % de visites par rapport à ${MOIS[(m + 11) % 12]}`);
  else morceaux.push(`${fmt(v)} visites`);
  if (sources[0]) morceaux.push(`surtout venues de ${sources[0][0].startsWith('Accès direct') ? 'l’accès direct (QR code, favori)' : sources[0][0]}`);
  if (v && moy[pic]) morceaux.push(`pic le ${JOURS[pic]}`);
  const resume = morceaux.join(', ') + '.';

  const nDem = demandes.length, nConf = demandes.filter((d) => d.statut === 'confirmee').length;
  const pct = (n: number, t: number) => (t ? Math.round((n / t) * 100) : 0);
  const fleche = (x: number | null, txt: string) => x === null ? `<span style="color:#888">pas de chiffre ${txt}</span>`
    : `<span style="color:${x >= 0 ? '#1b7f4b' : '#c0392b'};font-weight:bold">${x >= 0 ? '▲ +' : '▼ '}${x} %</span> ${txt}`;
  const liste = (t: string, rows: [string, number][], tot: number) => !rows.length ? '' : `
    <h3 style="font-size:15px;margin:22px 0 8px;color:#5a3d1e">${t}</h3>
    <table style="width:100%;border-collapse:collapse;font-size:14px">${rows.slice(0, 5).map(([k, n]) => `
      <tr><td style="padding:5px 0;border-bottom:1px solid #eee">${esc(k)}</td>
      <td style="padding:5px 0;border-bottom:1px solid #eee;text-align:right;white-space:nowrap"><b>${fmt(n)}</b> <span style="color:#888">(${pct(n, tot)} %)</span></td></tr>`).join('')}
    </table>`;

  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#222;line-height:1.5;max-width:560px">
    <p>Bonjour,</p>
    <p>Voici le bilan du site du Perroquet pour <b>${titre}</b>.</p>
    <p style="background:#fbf3e4;border-left:4px solid #d4a537;padding:12px 14px;margin:16px 0;font-size:16px"><b>En bref :</b> ${esc(resume)}</p>
    <table style="width:100%;border-collapse:collapse;text-align:center;margin:8px 0"><tr>
      <td style="padding:12px;border:1px solid #eee"><div style="font-size:26px;font-weight:bold;color:#5a3d1e">${fmt(v)}</div>visites</td>
      <td style="padding:12px;border:1px solid #eee"><div style="font-size:26px;font-weight:bold;color:#5a3d1e">${fmt(pv)}</div>pages vues</td>
      <td style="padding:12px;border:1px solid #eee"><div style="font-size:26px;font-weight:bold;color:#5a3d1e">${fmt(nDem)}</div>demande${nDem > 1 ? 's' : ''} de privatisation</td>
    </tr></table>
    <p style="font-size:14px;margin:10px 0 0">${fleche(vM, `par rapport à ${MOIS[(m + 11) % 12]}`)}<br>${fleche(vA, `par rapport à ${MOIS[m]} ${a - 1}`)}</p>
    ${meilleur && meilleur.visites ? `<p style="font-size:14px;margin:6px 0 0">Meilleure journée : <b>${JOURS[new Date(meilleur.jour + 'T12:00:00Z').getUTCDay()]} ${Number(meilleur.jour.slice(8))} ${MOIS[m]}</b> (${fmt(meilleur.visites)} visites).</p>` : ''}
    ${nDem ? `<p style="font-size:14px;margin:6px 0 0">Demandes de privatisation : ${nDem} reçue${nDem > 1 ? 's' : ''} par le site, ${nConf} confirmée${nConf > 1 ? 's' : ''}.</p>` : ''}
    ${liste('D’où viennent les visiteurs', sources, v)}
    ${liste('Pages les plus vues', pages, pv)}
    ${liste('Appareils', appareils, v)}
    ${liste('Pays', pays, v)}
    <p style="margin-top:22px">Tout le détail, jour par jour : espace gérant, onglet <b>Stats</b>.</p>
    <p style="color:#777;font-size:13px">E-mail envoyé automatiquement le 1er de chaque mois par le site leperroquet-macon.fr.</p></div>`;
  return { sujet: `Bilan du site – ${titre}`, html };
}

if (typeof Deno !== 'undefined' && !Deno.env.get('APERCU')) Deno.serve(async () => {
  const cle = Deno.env.get('RESEND_API_KEY');
  if (!cle) return new Response(JSON.stringify({ erreur: 'RESEND_API_KEY manquante' }), { status: 500 });
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  // Garde-fou : pas plus d'un rapport tous les 20 jours.
  const { data: der } = await sb.from('infos').select('valeur').eq('cle', 'rapport_dernier').maybeSingle();
  if (der?.valeur && Date.now() - Date.parse(der.valeur) < 20 * 24 * 3600 * 1000) {
    return new Response(JSON.stringify({ ok: true, ignore: 'déjà envoyé ce mois-ci' }), { headers: { 'Content-Type': 'application/json' } });
  }

  // Mois écoulé (heure de Paris)
  const ici = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
  let a = Number(ici.slice(0, 4)), m = Number(ici.slice(5, 7)) - 2;
  if (m < 0) { m = 11; a -= 1; }
  const cur = bornes(a, m), prec = bornes(m ? a : a - 1, m ? m - 1 : 11), an = bornes(a - 1, m);

  const lire = async (b: { debut: string; fin: string }) => {
    const { data, error } = await sb.from('stats_jour').select('*').gte('jour', b.debut).lte('jour', b.fin);
    if (error) throw new Error(error.message);
    return (data || []) as Ligne[];
  };
  let ls: Ligne[], avant: Ligne[], anDernier: Ligne[];
  try { [ls, avant, anDernier] = await Promise.all([lire(cur), lire(prec), lire(an)]); }
  catch (e) { return new Response(JSON.stringify({ erreur: 'stats : ' + (e as Error).message }), { status: 500 }); }
  const { data: dem } = await sb.from('reservations').select('statut').eq('source', 'site')
    .gte('cree_le', cur.debut + 'T00:00:00Z').lte('cree_le', cur.fin + 'T23:59:59Z');

  const { sujet, html } = construire(a, m, ls, avant, anDernier, (dem || []) as Demande[]);
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: EXPEDITEUR, to: [DESTINATAIRE], subject: sujet, html }),
  });
  if (!r.ok) return new Response(JSON.stringify({ erreur: 'Resend : ' + (await r.text()).slice(0, 300) }), { status: 502 });
  await sb.from('infos').upsert({ cle: 'rapport_dernier', valeur: new Date().toISOString() });
  return new Response(JSON.stringify({ ok: true, mois: `${MOIS[m]} ${a}` }), { headers: { 'Content-Type': 'application/json' } });
});
