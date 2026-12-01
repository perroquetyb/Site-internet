// Roue de secours de la traduction : traducteur de Cloudflare (Workers AI, offre gratuite, sans carte).
// Appelée par l'espace gérant quand MyMemory ne répond pas ou a atteint sa limite du jour.
// Réglage dans Cloudflare : Pages > le-perroquet > Paramètres > Liaisons > Workers AI, nom de la variable : AI.
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export async function onRequestPost({ request, env }) {
  // Uniquement depuis le site lui-même (évite qu'un autre site se serve du quota du bar).
  const origine = request.headers.get('Origin') || '';
  if (!/^https:\/\/(www\.)?leperroquet-macon\.fr$/.test(origine)) return json({ erreur: 'interdit' }, 403);
  if (!env.AI) return json({ erreur: 'Workers AI non relié' }, 503);
  let q = '';
  try { q = String((await request.json()).q || '').trim(); } catch (e) { return json({ erreur: 'requête illisible' }, 400); }
  if (!q || q.length > 1000) return json({ erreur: 'texte vide ou trop long' }, 400);
  try {
    const r = await env.AI.run('@cf/meta/m2m100-1.2b', { text: q, source_lang: 'french', target_lang: 'english' });
    return json({ traduction: String((r && r.translated_text) || '').trim() });
  } catch (e) {
    return json({ erreur: 'traduction impossible' }, 502);
  }
}
