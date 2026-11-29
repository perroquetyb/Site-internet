// Demande de privatisation : formulaire public → réservation « En attente » dans l'espace gérant.
(async () => {
  const $ = (id) => document.getElementById(id);
  const { t, lang } = I18N;
  I18N.apply();
  const debutPage = Date.now();
  const loc = lang === 'en' ? 'en-GB' : 'fr-FR';
  const fmt = (x) => lang === 'en' ? x : String(x).replace(':', 'h');
  const dateLong = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' });
  const intl = (n) => {
    let d = String(n || '').replace(/[^\d+]/g, '');
    if (!d) return '';
    if (d.startsWith('00')) d = '+' + d.slice(2);
    if (d.startsWith('0')) d = '+33' + d.slice(1);
    return d.startsWith('+') ? d : '+' + d;
  };

  const today = Api.today();
  $('f-jour').min = today;
  const max = new Date(today + 'T12:00:00Z'); max.setUTCDate(max.getUTCDate() + 365);
  $('f-jour').max = max.toISOString().slice(0, 10);

  let infos = {}, resv = [];
  try { [infos, resv] = await Promise.all([Api.infos(), Api.creneauxReserves().catch(() => [])]); } catch (e) { /* le formulaire marche quand même */ }
  const h = I18N.parse(infos.horaires);

  // Jours habituellement « sur réservation privée ».
  const prives = I18N.ORDRE.filter((d) => h[String(d)] && h[String(d)][2] === 'prive');
  if (prives.length) {
    const jours = prives.map((d) => I18N.JOURS[lang][d]);
    const liste = jours.length > 1 ? jours.slice(0, -1).join(', ') + (lang === 'en' ? ' and ' : ' et ') + jours[jours.length - 1] : jours[0];
    const x = h[String(prives[0])];
    $('dispo').textContent = `${t('Disponible à la réservation')}${lang === 'en' ? ':' : ' :'} ${liste}, ${fmt(x[0])} – ${fmt(x[1])}. ${t('Les autres jours, demandez-nous.')}`;
    $('dispo').hidden = false;
  }

  // Date choisie : horaires proposés et alerte si le bar est déjà réservé.
  $('f-jour').addEventListener('change', () => {
    const iso = $('f-jour').value;
    const deja = resv.find((r) => r.jour === iso);
    $('warn').hidden = !deja;
    if (deja) $('warn').textContent = `${t('Le bar est déjà réservé le')} ${dateLong(iso)}. ${t('Choisissez une autre date.')}`;
    $('send').disabled = !!deja;
    if (!iso) return;
    const x = h[String(new Date(iso + 'T12:00:00Z').getUTCDay())];
    if (x) { $('f-debut').value = x[0]; $('f-fin').value = x[1]; }
  });

  function erreur(msg) { $('err').textContent = msg; $('err').hidden = false; }
  const MSG = {
    'date invalide': 'Choisissez une date à venir (dans les 12 prochains mois).',
    'heure invalide': 'Indiquez une heure de début et de fin.',
    'nombre de personnes invalide': 'Indiquez le nombre de personnes (1 à 500).',
    'nom invalide': 'Indiquez votre nom.',
    'téléphone invalide': 'Indiquez un numéro de téléphone valide.',
    'trop de demandes en attente pour ce numéro': 'Vous avez déjà plusieurs demandes en attente : nous vous recontactons très vite.',
    "trop de demandes aujourd'hui, appelez le bar": "Trop de demandes aujourd'hui : merci d'appeler le bar."
  };

  $('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('err').hidden = true;
    const opt = $('f-type').selectedOptions[0];
    const d = {
      jour: $('f-jour').value, debut: $('f-debut').value, fin: $('f-fin').value,
      personnes: parseInt($('f-pers').value, 10) || 0,
      evenement: opt ? (opt.dataset.fr || opt.textContent) : '',
      client: $('f-nom').value.trim(), telephone: $('f-tel').value.trim(),
      message: $('f-msg').value.trim(), site: $('f-site').value
    };
    // Vérifications avant envoi.
    if (!d.jour || d.jour < today) return erreur(t(MSG['date invalide']));
    if (!d.debut || !d.fin) return erreur(t(MSG['heure invalide']));
    if (d.personnes < 1 || d.personnes > 500) return erreur(t(MSG['nombre de personnes invalide']));
    if (d.client.length < 2) return erreur(t(MSG['nom invalide']));
    if (intl(d.telephone).length < 11) return erreur(t(MSG['téléphone invalide']));
    if (!$('f-ok').checked) return erreur(t('Cochez la case pour accepter que nous utilisions vos coordonnées.'));

    $('send').disabled = true;
    $('send').textContent = t('Envoi…');
    try {
      // Robot (champ caché rempli ou formulaire rempli en moins de 3 s) : on fait comme si c'était envoyé.
      if (!d.site && Date.now() - debutPage > 3000) await Api.demandePrivatisation(d);
      $('form').hidden = true;
      $('dispo').hidden = true;
      $('done').hidden = false;
      const wa = intl(infos.whatsapp);
      if (wa) {
        const txt = `${t('Bonjour, je viens d\'envoyer une demande de privatisation sur le site')} : ${dateLong(d.jour)}, ${fmt(d.debut)} – ${fmt(d.fin)}, ${d.personnes} ${t('personnes')} (${d.evenement}). ${d.client}`;
        $('wa').href = `https://wa.me/${wa.slice(1)}?text=${encodeURIComponent(txt)}`;
        $('wa').hidden = false;
      }
      $('done').scrollIntoView({ block: 'start' });
    } catch (err) {
      console.error(err);
      const m = String(err && err.message || '');
      const k = Object.keys(MSG).find((x) => m.includes(x));
      erreur(k ? t(MSG[k]) : t("L'envoi a échoué. Réessayez ou appelez le bar."));
      $('send').disabled = false;
      $('send').textContent = t('Envoyer ma demande');
    }
  });
})();
