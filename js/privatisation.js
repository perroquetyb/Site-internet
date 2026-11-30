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
  const jourDemande = new URLSearchParams(location.search).get('jour');

  let infos = {}, resv = [], cocktails = [];
  try {
    [infos, resv, cocktails] = await Promise.all([Api.infos(), Api.creneauxReserves().catch(() => []), Api.cocktails().catch(() => [])]);
  } catch (e) { /* le formulaire marche quand même */ }

  // Atouts : nombre de cocktails, photos, capacité et formules saisies par le gérant.
  const dispos = cocktails.filter((c) => c.dispo && c.nom);
  if (dispos.length) $('atout-cocktails').textContent = `${dispos.length} ${t('cocktails signature et sans alcool, préparés sur place.')}`;
  if (Galerie.afficher($('galerie'), Galerie.lire(infos))) { $('galerie').hidden = false; $('t-gal').hidden = false; }
  if (window.Avis && Avis.afficher($('avis'), infos)) $('bloc-avis').hidden = false;
  const photos = dispos.filter((c) => c.photo_url).slice(0, 6);
  if (photos.length >= 2) {
    $('photos').innerHTML = photos.map((c) => `<figure><img src="${esc(c.photo_url)}" width="300" height="300" decoding="async" alt="${esc(t('Cocktail'))} ${esc(c.nom)}" loading="lazy"><figcaption>${esc(c.nom)}</figcaption></figure>`).join('');
    $('photos').hidden = false;
  }
  const cap = parseInt(infos.priv_capacite, 10);
  if (cap > 0) {
    $('atout-capacite').querySelector('span').textContent = `${t("Jusqu'à")} ${cap} ${t('personnes')}.`;
    $('atout-capacite').hidden = false;
  }
  const formules = (lang === 'en' && infos.priv_formules_en) || infos.priv_formules;
  if (formules) { $('formules-txt').textContent = formules; $('formules').hidden = false; }
  const h = I18N.parse(infos.horaires);

  // Jours habituellement « sur réservation privée ».
  const prives = I18N.ORDRE.filter((d) => h[String(d)] && h[String(d)][2] === 'prive');
  if (prives.length) {
    const jours = prives.map((d) => I18N.JOURS[lang][d]);
    const liste = jours.length > 1 ? jours.slice(0, -1).join(', ') + (lang === 'en' ? ' and ' : ' et ') + jours[jours.length - 1] : jours[0];
    const x = h[String(prives[0])];
    const texte = `${t('Disponible à la réservation')}${lang === 'en' ? ':' : ' :'} ${liste}, ${fmt(x[0])} – ${fmt(x[1])}. ${t('Les autres jours, demandez-nous.')}`;
    $('dispo').innerHTML = `<span class="devis-badge">${esc(t('Réservation sur devis'))}</span><span>${esc(texte)}</span>`;
    $('dispo').hidden = false;
    $('faq-jours').querySelector('p').textContent = `${t('Réservation sur devis')}. ${texte}`;
    $('faq-jours').hidden = false;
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

  // Date choisie dans l'agenda de l'accueil : déjà remplie dans le formulaire.
  if (/^\d{4}-\d{2}-\d{2}$/.test(jourDemande || '') && jourDemande >= today) {
    $('f-jour').value = jourDemande;
    $('f-jour').dispatchEvent(new Event('change'));
  }

  function erreur(msg) { $('err').textContent = msg; $('err').hidden = false; }
  const MSG = {
    'date invalide': 'Choisissez une date à venir (dans les 12 prochains mois).',
    'heure invalide': 'Indiquez une heure de début et de fin.',
    'nombre de personnes invalide': 'Indiquez le nombre de personnes (1 à 500).',
    'nom invalide': 'Indiquez votre nom.',
    'téléphone invalide': 'Indiquez un numéro de téléphone valide.',
    'e-mail invalide': 'Indiquez une adresse e-mail valide : vous y recevrez la confirmation.',
    'trop de demandes en attente pour ce numéro': 'Vous avez déjà plusieurs demandes en attente : nous vous recontactons très vite.',
    "trop de demandes aujourd'hui, appelez le bar": "Trop de demandes aujourd'hui : merci d'appeler le bar."
  };

  $('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('err').hidden = true;
    const occ = document.querySelector('input[name="occ"]:checked');
    const d = {
      jour: $('f-jour').value, debut: $('f-debut').value, fin: $('f-fin').value,
      personnes: parseInt($('f-pers').value, 10) || 0,
      evenement: occ ? occ.value : '',
      client: $('f-nom').value.trim(), telephone: $('f-tel').value.trim(),
      email: $('f-email').value.trim().toLowerCase(), langue: lang,
      message: $('f-msg').value.trim(), site: $('f-site').value
    };
    // Vérifications avant envoi.
    if (!d.jour || d.jour < today) return erreur(t(MSG['date invalide']));
    if (!d.debut || !d.fin) return erreur(t(MSG['heure invalide']));
    if (d.personnes < 1 || d.personnes > 500) return erreur(t(MSG['nombre de personnes invalide']));
    if (d.client.length < 2) return erreur(t(MSG['nom invalide']));
    if (intl(d.telephone).length < 11) return erreur(t(MSG['téléphone invalide']));
    if (!/^[^@\s<>"]+@[^@\s<>"]+\.[a-z]{2,}$/i.test(d.email)) return erreur(t(MSG['e-mail invalide']));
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
