// Fonction Supabase « notifier-demande » : envoie un e-mail au bar pour chaque nouvelle
// demande de privatisation faite sur le site (réservations source = 'site', pas encore notifiées).
// Appelée automatiquement par la base juste après une demande (voir maj-6-alerte.sql).
// Elle n'accepte aucun contenu de l'extérieur : elle relit elle-même les demandes en base,
// donc l'appeler en boucle ne peut pas servir à envoyer des messages arbitraires.
// Secrets à définir dans Supabase (Edge Functions > Secrets) : RESEND_API_KEY (obligatoire), ALERTE_EMAIL (facultatif).
import { createClient } from 'npm:@supabase/supabase-js@2';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const dateFr = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

Deno.serve(async () => {
  const cle = Deno.env.get('RESEND_API_KEY');
  const dest = Deno.env.get('ALERTE_EMAIL') || 'perroquet.yb@gmail.com';
  if (!cle) return new Response(JSON.stringify({ erreur: 'RESEND_API_KEY manquante' }), { status: 500 });

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data, error } = await sb.from('reservations').select('*')
    .eq('source', 'site').eq('notifie', false).order('cree_le').limit(10);
  if (error) return new Response(JSON.stringify({ erreur: error.message }), { status: 500 });

  let envoyes = 0;
  for (const r of data ?? []) {
    const tel = String(r.telephone || '');
    const telIntl = tel.startsWith('0') ? '33' + tel.slice(1) : tel.replace(/^\+/, '');
    const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#222">
      <h2 style="margin:0 0 12px">Nouvelle demande de privatisation</h2>
      <p><b>${esc(dateFr(r.jour))}</b>, de ${esc(r.debut)} à ${esc(r.fin)}<br>
      ${esc(r.personnes)} personnes · ${esc(r.evenement || 'Occasion non précisée')}</p>
      <p><b>${esc(r.client)}</b><br>Téléphone : <a href="tel:${esc(tel)}">${esc(tel)}</a>
      · <a href="https://wa.me/${esc(telIntl)}">WhatsApp</a></p>
      ${r.note ? `<p>Message : ${esc(r.note)}</p>` : ''}
      <p>La demande est « En attente » dans l'espace gérant, onglet Résas :<br>
      <a href="https://leperroquet-macon.fr/admin.html">leperroquet-macon.fr/admin.html</a></p>
      <p style="color:#777;font-size:13px">Rappelez le client, puis passez la réservation en « Confirmée » ou « Annulée ».</p></div>`;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Le Perroquet <onboarding@resend.dev>',
        to: [dest],
        subject: `Nouvelle demande de privatisation – ${dateFr(r.jour)} – ${r.personnes} pers.`,
        html,
      }),
    });
    if (res.ok) {
      await sb.from('reservations').update({ notifie: true }).eq('id', r.id);
      envoyes++;
    }
  }
  return new Response(JSON.stringify({ envoyes }), { headers: { 'Content-Type': 'application/json' } });
});
