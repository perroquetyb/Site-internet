// Fonction Supabase « stats-cloudflare » : recopie chaque jour les statistiques de visite
// (Cloudflare Web Analytics) dans la table stats_jour, pour garder un historique illimité.
// Appelée chaque nuit par la base (voir maj-7-stats.sql) ; accepte { "jours": n } pour
// récupérer les n derniers jours (au premier lancement) ou { "jour": "AAAA-MM-JJ" }.
// Elle n'écrit que des chiffres agrégés et ne renvoie rien de sensible.
// Secret à définir dans Supabase (Edge Functions > Secrets) : CF_API_TOKEN (lecture seule « Account Analytics »).
import { createClient } from 'npm:@supabase/supabase-js@2';

const COMPTE = Deno.env.get('CF_ACCOUNT_ID') || '697e1b8b8197707bb9004ff5e1b985fe';
const SITE = Deno.env.get('CF_SITE_TAG') || '9580c7ff74974133b6a34f20bb2a0594';

const REQ = `query($compte: string!, $site: string!, $jour: Date!) {
  viewer { accounts(filter: { accountTag: $compte }) {
    total: rumPageloadEventsAdaptiveGroups(limit: 1, filter: { siteTag: $site, date: $jour }) { count sum { visits } }
    pages: rumPageloadEventsAdaptiveGroups(limit: 30, orderBy: [count_DESC], filter: { siteTag: $site, date: $jour }) { count dimensions { requestPath } }
    sources: rumPageloadEventsAdaptiveGroups(limit: 30, orderBy: [count_DESC], filter: { siteTag: $site, date: $jour }) { count sum { visits } dimensions { refererHost } }
    appareils: rumPageloadEventsAdaptiveGroups(limit: 10, orderBy: [count_DESC], filter: { siteTag: $site, date: $jour }) { count dimensions { deviceType } }
    pays: rumPageloadEventsAdaptiveGroups(limit: 20, orderBy: [count_DESC], filter: { siteTag: $site, date: $jour }) { count dimensions { countryName } }
  } }
}`;

// « /boissons.html » et « /boissons » sont la même page.
const page = (p: string) => (p || '/').replace(/\.html$/, '').replace(/\/index$/, '/') || '/';
const parisAujourdhui = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
const decaler = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

async function lireJour(cle: string, jour: string) {
  const res = await fetch('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: REQ, variables: { compte: COMPTE, site: SITE, jour } }),
  });
  const j = await res.json();
  if (j.errors?.length) throw new Error(j.errors.map((e: { message: string }) => e.message).join(' ; '));
  const a = j.data?.viewer?.accounts?.[0] ?? {};
  const somme = (list: Array<Record<string, unknown>>, cleDim: string, transf = (x: string) => x || 'inconnu') => {
    const o: Record<string, number> = {};
    for (const g of list ?? []) {
      const k = transf(String((g.dimensions as Record<string, string>)?.[cleDim] ?? ''));
      o[k] = (o[k] || 0) + Number(g.count || 0);
    }
    return o;
  };
  const sources: Record<string, number> = {};
  for (const g of a.sources ?? []) {
    const h = String(g.dimensions?.refererHost || '').replace(/^www\./, '');
    const k = !h || /leperroquet-macon\.fr$|pages\.dev$/.test(h) ? 'direct' : h;
    sources[k] = (sources[k] || 0) + Number(g.sum?.visits ?? g.count ?? 0);
  }
  return {
    jour,
    pages_vues: Number(a.total?.[0]?.count || 0),
    visites: Number(a.total?.[0]?.sum?.visits || 0),
    pages: somme(a.pages, 'requestPath', page),
    sources,
    appareils: somme(a.appareils, 'deviceType'),
    pays: somme(a.pays, 'countryName'),
  };
}

Deno.serve(async (req) => {
  const cle = Deno.env.get('CF_API_TOKEN');
  if (!cle) return new Response(JSON.stringify({ erreur: 'CF_API_TOKEN manquante' }), { status: 500 });
  let corps: { jours?: number; jour?: string } = {};
  try { corps = await req.json(); } catch { /* corps vide */ }

  const auj = parisAujourdhui();
  const jours: string[] = [];
  if (corps.jour && /^\d{4}-\d{2}-\d{2}$/.test(corps.jour)) jours.push(corps.jour);
  else {
    // Par défaut : hier et aujourd'hui (aujourd'hui sera complété la nuit suivante).
    const n = Math.min(Math.max(Number(corps.jours) || 2, 1), 190);
    for (let k = n - 1; k >= 0; k--) jours.push(decaler(auj, -k));
  }

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const faits: string[] = [], erreurs: string[] = [];
  for (const jour of jours) {
    try {
      const ligne = await lireJour(cle, jour);
      if (!ligne.pages_vues && !ligne.visites) { faits.push(jour + ' (0)'); continue; }
      const { error } = await sb.from('stats_jour').upsert({ ...ligne, maj_le: new Date().toISOString() });
      if (error) throw error;
      faits.push(jour);
    } catch (e) {
      erreurs.push(`${jour} : ${(e as Error).message}`);
    }
  }
  return new Response(JSON.stringify({ faits, erreurs }), { headers: { 'Content-Type': 'application/json' } });
});
