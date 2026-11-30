// Fonction Supabase « emails-clients » : e-mails automatiques aux clients qui ont laissé leur adresse.
//  1. « Demande bien reçue »   : demande faite sur le site, encore en attente.
//  2. « Réservation confirmée » : dès que le gérant passe la réservation en « Confirmée ».
//  3. Rappel la veille         : réservations confirmées du lendemain (tâche automatique de 16h).
// Appelée par la base (voir maj-8-emails-clients.sql). Elle n'accepte aucun contenu de l'extérieur :
// elle relit elle-même la base et coche chaque envoi, donc un même e-mail ne part jamais deux fois.
// Secret nécessaire dans Supabase (Edge Functions > Secrets) : RESEND_API_KEY (déjà en place).
import { createClient } from 'npm:@supabase/supabase-js@2';

const EXPEDITEUR = 'Le Perroquet <contact@leperroquet-macon.fr>';
const REPONSE = 'perroquet.yb@gmail.com';
const ADRESSE = '16 Petite Rue Franche, 71000 Mâcon';
const SITE = 'https://leperroquet-macon.fr';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const jourParis = (decal = 0) => {
  const d = new Date(Date.now() + decal * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
};
const dateLong = (iso: string, en: boolean) => new Date(iso + 'T12:00:00Z').toLocaleDateString(en ? 'en-GB' : 'fr-FR',
  { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const heure = (h: string, en: boolean) => en ? h : String(h || '').replace(':', 'h');
const telAffiche = (t: string) => String(t || '').replace(/^\+33/, '0').replace(/(\d{2})(?=\d)/g, '$1 ').trim();

type Resa = Record<string, any>;
type Genre = 'recu' | 'confirme' | 'rappel';

function message(g: Genre, r: Resa, tel: string) {
  const en = r.langue === 'en';
  const quand = `${dateLong(r.jour, en)}, ${heure(r.debut, en)} – ${heure(r.fin, en)}`;
  const qui = `${r.personnes} ${en ? 'guests' : 'personnes'}${r.evenement ? ' · ' + r.evenement : ''}`;
  const T = en ? {
    recu: ['We have received your request', 'Thank you! Your private hire request has arrived. We will contact you shortly to confirm it.',
      'Your booking is only final once we have confirmed it.'],
    confirme: ['Your booking is confirmed', 'Great news: Le Perroquet is booked for you.', 'See you soon!'],
    rappel: ['See you tomorrow at Le Perroquet', 'A quick reminder of your private event tomorrow.', 'We look forward to welcoming you!'],
    bonjour: 'Hello', contact: 'A question or a change? Call or WhatsApp us', ou: 'or simply reply to this e-mail.',
    sujet: { recu: 'Request received', confirme: 'Booking confirmed', rappel: 'See you tomorrow' },
  } : {
    recu: ['Demande bien reçue', 'Merci ! Votre demande de privatisation est bien arrivée. Nous vous recontactons rapidement pour la confirmer.',
      'La réservation n\'est définitive qu\'après notre confirmation.'],
    confirme: ['Votre réservation est confirmée', 'Bonne nouvelle : Le Perroquet est réservé pour vous.', 'À très bientôt !'],
    rappel: ['À demain au Perroquet', 'Petit rappel de votre événement privé de demain.', 'Nous avons hâte de vous accueillir !'],
    bonjour: 'Bonjour', contact: 'Une question, un changement ? Appelez-nous ou écrivez sur WhatsApp au', ou: 'ou répondez simplement à cet e-mail.',
    sujet: { recu: 'Demande bien reçue', confirme: 'Réservation confirmée', rappel: 'À demain' },
  };
  const [titre, intro, fin] = T[g];
  const html = `<div style="background:#1f140e;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">
  <div style="max-width:520px;margin:0 auto;background:#fffaf2;border-radius:14px;overflow:hidden">
    <div style="background:#1f140e;padding:22px 18px 18px;text-align:center">
      <img src="${SITE}/img/logo.png" alt="Le Perroquet" width="60" height="141" style="display:inline-block;width:60px;height:141px;border:0">
      <div style="margin-top:12px;font-family:Georgia,'Times New Roman',serif;font-size:22px;letter-spacing:4px;color:#e2bd72">LE PERROQUET</div>
      <div style="margin-top:4px;font-size:12px;letter-spacing:2px;color:#b89a6a;text-transform:uppercase">Cocktail bar · Mâcon</div>
    </div>
    <div style="padding:24px 22px;color:#2a1d14;font-size:15px;line-height:1.55">
      <h1 style="margin:0 0 14px;font-size:22px;color:#1f140e">${esc(titre)}</h1>
      <p style="margin:0 0 14px">${esc(T.bonjour)} ${esc(r.client)},</p>
      <p style="margin:0 0 16px">${esc(intro)}</p>
      <div style="background:#f3e6cf;border-radius:10px;padding:14px 16px;margin:0 0 16px">
        <b>${esc(quand)}</b><br>${esc(qui)}<br>
        <span style="color:#6b5845">Le Perroquet · ${esc(ADRESSE)}</span>
      </div>
      <p style="margin:0 0 16px">${esc(fin)}</p>
      <p style="margin:0;color:#6b5845;font-size:14px">${esc(T.contact)} <a href="tel:${esc(tel)}" style="color:#a3611b">${esc(telAffiche(tel))}</a>, ${esc(T.ou)}</p>
    </div>
    <div style="padding:14px;text-align:center;font-size:12px;color:#8a7864;border-top:1px solid #eadcc4">
      <a href="${SITE}" style="color:#8a7864">leperroquet-macon.fr</a>
    </div>
  </div></div>`;
  const texte = `${titre}\n\n${T.bonjour} ${r.client},\n\n${intro}\n\n${quand}\n${qui}\nLe Perroquet · ${ADRESSE}\n\n${fin}\n\n${T.contact} ${telAffiche(tel)}, ${T.ou}\n${SITE}`;
  return { sujet: `Le Perroquet – ${T.sujet[g]} – ${dateLong(r.jour, en)}`, html, texte };
}

Deno.serve(async () => {
  const cle = Deno.env.get('RESEND_API_KEY');
  if (!cle) return new Response(JSON.stringify({ erreur: 'RESEND_API_KEY manquante' }), { status: 500 });
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const auj = jourParis(0), demain = jourParis(1);
  const { data: inf } = await sb.from('infos').select('valeur').eq('cle', 'telephone').maybeSingle();
  const tel = String(inf?.valeur || '+33782832500');

  // À envoyer : demandes reçues (48 h max), confirmations à venir, rappels de demain.
  const [a, b, c] = await Promise.all([
    sb.from('reservations').select('*').neq('email', '').eq('source', 'site').eq('statut', 'attente').eq('recu_envoye', false)
      .gte('cree_le', new Date(Date.now() - 2 * 86400000).toISOString()).limit(20),
    sb.from('reservations').select('*').neq('email', '').eq('statut', 'confirmee').eq('confirme_envoye', false).gte('jour', auj).limit(20),
    sb.from('reservations').select('*').neq('email', '').eq('statut', 'confirmee').eq('rappel_envoye', false).eq('jour', demain).limit(50),
  ]);
  const err = a.error || b.error || c.error;
  if (err) return new Response(JSON.stringify({ erreur: err.message }), { status: 500 });

  const taches: [Genre, Resa, Record<string, boolean>][] = [
    ...(a.data ?? []).map((r) => ['recu', r, { recu_envoye: true }] as [Genre, Resa, Record<string, boolean>]),
    // Confirmation pour demain ou aujourd'hui : elle tient lieu de rappel.
    ...(b.data ?? []).map((r) => ['confirme', r, r.jour <= demain ? { confirme_envoye: true, rappel_envoye: true } : { confirme_envoye: true }] as [Genre, Resa, Record<string, boolean>]),
    ...(c.data ?? []).filter((r) => r.confirme_envoye).map((r) => ['rappel', r, { rappel_envoye: true }] as [Genre, Resa, Record<string, boolean>]),
  ];

  const bilan: Record<string, number> = { recu: 0, confirme: 0, rappel: 0, echecs: 0 };
  for (const [g, r, coche] of taches) {
    // On coche d'abord (verrou) : si deux appels arrivent en même temps, un seul envoie.
    const champ = Object.keys(coche)[0];
    const { data: pris } = await sb.from('reservations').update(coche).eq('id', r.id).eq(champ, false).select('id');
    if (!pris?.length) continue;
    const m = message(g, r, tel);
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: EXPEDITEUR, to: [r.email], reply_to: REPONSE, subject: m.sujet, html: m.html, text: m.texte }),
    });
    if (res.ok) bilan[g]++;
    else {
      bilan.echecs++;
      console.error(g, r.id, res.status, await res.text());
      // Échec : on décoche pour réessayer au prochain passage.
      const annule: Record<string, boolean> = {};
      for (const k of Object.keys(coche)) annule[k] = false;
      await sb.from('reservations').update(annule).eq('id', r.id);
    }
  }
  return new Response(JSON.stringify(bilan), { headers: { 'Content-Type': 'application/json' } });
});
