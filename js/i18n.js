// Langue (français / anglais) et horaires d'ouverture, partagés par l'accueil et la carte.
window.I18N = (() => {
  const KEY = 'perroquet-lang';
  const get = () => {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'fr') return q;
    try { const s = localStorage.getItem(KEY); if (s) return s; } catch (e) { /* stockage indisponible */ }
    return (navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en';
  };
  let lang = get();
  const set = (l) => { try { localStorage.setItem(KEY, l); } catch (e) { /* idem */ } };

  const EN = {
    'COCKTAIL BAR': 'COCKTAIL BAR',
    'Accueil': 'Home',
    'LE MUR DU PERROQUET': 'THE PERROQUET WALL',
    'Promenez-vous dans nos souvenirs': 'Wander through our memories',
    'Glissez': 'Drag',
    'Touchez pour agrandir': 'Tap to enlarge',
    'Venez laisser votre mot': 'Come and leave your mark',
    'Venez écrire sur le tableau !': 'Come and write on the board!',
    'Tableau du': 'Board from',
    'Plans (iPhone)': 'Maps (iPhone)',
    "Copier l'adresse": 'Copy the address',
    'Adresse copiée ✓': 'Address copied ✓',
    'Annuler': 'Cancel',
    'Se connecter': 'Log in',
    'Suivez-nous': 'Follow us',
    'Infos pratiques': 'Useful info',
    'Carte des boissons': 'Drinks menu',
    'Cocktails': 'Cocktails',
    'Cocktails sans alcool': 'Alcohol-free cocktails',
    'AMBIANCE': 'VIBE',
    'Concerts live': 'Live music',
    'Cours de danse': 'Dance classes',
    'Variété française': 'French pop',
    'NOUS TROUVER': 'FIND US',
    'Itinéraire': 'Directions',
    'Ouvrir Maps': 'Open Maps',
    'HORAIRES': 'OPENING HOURS',
    'SOIRÉES À VENIR': 'UPCOMING EVENTS',
    'Appeler': 'Call',
    'Réserver une table': 'Book a table',
    'Cocktail du moment': 'Cocktail of the moment',
    'Mentions légales': 'Legal notice',
    "L'abus d'alcool est dangereux pour la santé, à consommer avec modération.": 'Alcohol abuse is dangerous for your health. Please drink responsibly.',
    'RÉSERVÉ AU GÉRANT': 'MANAGER ONLY',
    'Modifier les prix, les cocktails, les photos et le wifi.': 'Edit prices, cocktails, photos and wifi.',
    'Espace gérant': 'Manager area',
    'Boissons': 'Drinks',
    'Sans alcool': 'Alcohol-free',
    'La carte': 'The menu',
    'Les cocktails': 'Cocktails',
    'Chargement de la carte…': 'Loading the menu…',
    'La carte arrive bientôt.': 'The menu is coming soon.',
    'Impossible de charger la carte. Réessayez dans un instant.': 'The menu could not be loaded. Please try again in a moment.',
    'Photo bientôt disponible': 'Photo coming soon',
    'Fermer': 'Close',
    'Aucune soirée annoncée pour le moment.': 'No events announced yet.',
    'Ouvert': 'Open',
    'Fermé': 'Closed',
    'ferme à': 'closes at',
    'ouvre à': 'opens at',
    "ouvre aujourd'hui à": 'opens today at',
    'ouvre demain à': 'opens tomorrow at',
    'ouvre': 'opens',
    'à': 'at',
    'fermé': 'closed',
    'Établissement réservé': 'Private event',
    'Nouveau': 'New',
    'Coup de cœur': 'Our favourite',
    'Maison': 'House special',
    'SOIRÉES & COURS DE DANSE': 'DANCE NIGHTS & CLASSES',
    'Les Jeudis Tropicaux à Mâcon': 'Tropical Thursdays in Mâcon',
    "Le jeudi, Le Perroquet se transforme en piste de danse : une initiation pour apprendre les premiers pas, puis une soirée dansante gratuite jusqu'à 1h.": 'On Thursdays, Le Perroquet becomes a dance floor: a beginner-friendly class to learn the first steps, then a free dance party until 1 am.',
    'Voir le programme': 'See the programme',
    'Réserver ma place': 'Book my spot',
    'COMMENT ÇA SE PASSE ?': 'HOW DOES IT WORK?',
    "20h30 – 21h30 : l'initiation": '8:30 – 9:30 pm: the class',
    "Un cours pour tous les niveaux, débutants compris, avec Erwan Geneviève, professeur de l'association Sonrisa de Baile. 5 €.": 'A class for all levels, beginners welcome, with Erwan Geneviève, teacher at the Sonrisa de Baile association. €5.',
    '21h30 – 1h : la soirée dansante': '9:30 pm – 1 am: the dance party',
    'Entrée gratuite : on met en pratique sur la piste, sur les meilleurs sons tropicaux.': 'Free entry: practise on the dance floor to the best tropical sounds.',
    'Toute la soirée : le bar à cocktails': 'All night: the cocktail bar',
    'Cocktails signature et sans alcool pour se rafraîchir entre deux danses.': 'Signature and alcohol-free cocktails to cool down between dances.',
    'Horaires et tarif habituels des Jeudis Tropicaux : vérifiez le détail de chaque date dans le programme ci-dessous.': 'Usual times and price of Tropical Thursdays: check each date in the programme below.',
    'LES DANSES': 'THE DANCES',
    'Né aux Antilles : une danse à deux, fluide et sensuelle.': 'From the French West Indies: a smooth, sensual partner dance.',
    'Venue de République dominicaine : rythmée, joyeuse, avec un jeu de pieds caractéristique.': 'From the Dominican Republic: rhythmic and joyful, with distinctive footwork.',
    "La danse d'Haïti : un balancement tranquille, idéal pour débuter.": "Haiti's dance: a relaxed sway, perfect for beginners.",
    "Originaire d'Angola : une danse lente et connectée, tout en douceur.": 'From Angola: a slow, connected and gentle dance.',
    'AU PROGRAMME': 'PROGRAMME',
    'Le prochain programme arrive bientôt : suivez-nous sur Instagram @perroquet.by.': 'The next programme is coming soon: follow us on Instagram @perroquet.by.',
    'Faut-il savoir danser ?': 'Do I need to know how to dance?',
    "Non. L'initiation est ouverte à tous les niveaux, débutants compris.": 'No. The class is open to all levels, beginners welcome.',
    'Combien ça coûte ?': 'How much does it cost?',
    "L'initiation coûte 5 € ; la soirée dansante qui suit est gratuite.": 'The class costs €5; the dance party afterwards is free.',
    'Quelles danses sont au programme ?': 'Which dances are on the programme?',
    'Zouk, bachata dominicaine, kompa et kizomba, selon les jeudis : le programme du mois est juste au-dessus.': "Zouk, Dominican bachata, kompa and kizomba, depending on the Thursday: this month's programme is just above.",
    'Soirées & cours de danse': 'Dance nights & classes',
    'Tout le programme': 'Full programme',
    'Trois soirs, trois ambiances': 'Three nights, three vibes',
    'Rechercher une boisson ou un cocktail': 'Search a drink or a cocktail',
    'Filtrer la carte': 'Filter the menu',
    'Suggestions': 'Suggestions',
    'Tout': 'All',
    'Bières': 'Beers',
    'Vins': 'Wines',
    'Spiritueux': 'Spirits',
    'Shooters': 'Shots',
    'Bouteilles': 'Bottles',
    'Nouveautés': 'New',
    'résultat': 'result',
    'résultats': 'results',
    'Aucune boisson ne correspond.': 'No drink matches.',
    'Sons de la soirée': 'Music of the night',
    'Agrandir la photo': 'Enlarge the photo',
    'SOIRÉES SPÉCIALES': 'SPECIAL EVENTS',
    'Faut-il venir accompagné ?': 'Do I need to come with someone?',
    'Non, pas besoin de partenaire pour l’initiation du jeudi. Mais plus on est de fous, plus on rit !': 'No, you don’t need a partner for the Thursday beginner class. But the more, the merrier!',
    'Et le vendredi et le samedi ? Seul, en duo ou en bande : le DJ s’occupe de mettre tout le monde sur la piste.': 'And on Fridays and Saturdays? Solo, as a duo or with your crew: the DJ gets everyone on the dance floor.',
    'Le jeudi on apprend à danser, le vendredi on lance le week-end, le samedi on fait la fête : touchez un soir pour tout savoir.': 'Thursday you learn to dance, Friday you kick off the weekend, Saturday you party: tap a night to find out more.',
    'Et le vendredi et le samedi ?': 'What about Fridays and Saturdays?',
    'Soirées DJ de 18h à 1h, avec un thème différent chaque semaine : afro, urbain et R&B le vendredi ; latino, caribéen, afro ou années 2000 le samedi.': 'DJ nights from 6 pm to 1 am, with a different theme every week: afro, urban and R&B on Fridays; Latin, Caribbean, afro or 2000s on Saturdays.',
    'Comment ajouter une soirée à mon agenda ?': 'How do I add an event to my calendar?',
    'Touchez « Ajouter à mon agenda » sous la date : Google Agenda, ou l’agenda de votre téléphone ou de votre ordinateur (Apple, Samsung, Outlook…).': 'Tap “Add to my calendar” under the date: Google Calendar, or your phone or computer calendar (Apple, Samsung, Outlook…).',
    'Voir l’affiche': 'See the poster',
    'Toutes les soirées du mois': 'All this month’s events',
    'Ajouter à mon agenda': 'Add to my calendar',
    'Partager': 'Share',
    'Agenda du téléphone (Apple, Samsung, Outlook…)': 'Phone calendar (Apple, Samsung, Outlook…)',
    'Copier le lien': 'Copy link',
    'Lien copié': 'Link copied',
    'Copiez ce lien :': 'Copy this link:',
    "L'AMBIANCE EN PHOTOS": 'THE VIBE IN PICTURES',
    'ILS EN PARLENT': 'WHAT GUESTS SAY',
    'avis Google': 'Google reviews',
    'sur Google': 'on Google',
    'Laisser un avis': 'Leave a review',
    'Voir tous les avis': 'See all reviews',
    'Lire la suite': 'Read more',
    'Réservé (privé)': 'Booked (private)',
    'Mois précédent': 'Previous month',
    'Mois suivant': 'Next month',
    'Touchez un jour qui brille pour voir la soirée.': 'Tap a glowing day to see the event.',
    'Le bar est privatisé ce jour-là.': 'The bar is privately booked that day.',
    'Réserver ce jour': 'Book this day',
    "Voir l'affiche en grand": 'See the full poster',
    "Glissez ou touchez l'affiche pour voir la suivante": 'Swipe or tap the poster to see the next one',
    "paquet d'affiches": 'stack of posters',
    'Affiche des soirées du Perroquet': 'Le Perroquet event poster',
    'Installer': 'Install',
    'Installer Le Perroquet': 'Install Le Perroquet',
    "Sur l'écran d'accueil de votre téléphone": 'On your phone home screen',
    "Touchez l'icône <b>Partager</b>, en bas de l'écran (en haut sur iPad).": 'Tap the <b>Share</b> icon at the bottom of the screen (at the top on iPad).',
    "Choisissez <b>« Sur l'écran d'accueil »</b>, puis <b>Ajouter</b>.": 'Choose <b>“Add to Home Screen”</b>, then <b>Add</b>.',
    'Ouvrez le <b>menu</b> du navigateur (les trois points ⋮).': 'Open the browser <b>menu</b> (the three dots ⋮).',
    "Choisissez <b>« Installer l'application »</b> ou <b>« Ajouter à l'écran d'accueil »</b>.": 'Choose <b>“Install app”</b> or <b>“Add to Home screen”</b>.',
    "↓ L'icône Partager est en bas de Safari ↓": '↓ The Share icon is at the bottom of Safari ↓',
    'Voir les photos': 'See the photos',
    'Variété française': 'French pop',
    'Concerts live': 'Live concerts',
    'Cours de danse': 'Dance classes',
    "Lire l'avis en entier sur Google": 'Read the full review on Google',
    'Photos': 'Photos',
    'Photo précédente': 'Previous photo',
    'Photo suivante': 'Next photo',
    'Ambiance au Perroquet': 'The vibe at Le Perroquet',
    'Votre événement': 'Your event',
    'Horaires': 'Times',
    'Vos coordonnées': 'Your details',
    'EVJF / EVG': 'Bachelor(ette) party',
    "Sans engagement : la réservation n'est définitive qu'après notre confirmation.": 'No commitment: the booking is only final once we confirm it.',
    'Bar à privatiser au centre-ville de Mâcon': 'A bar to book privately in central Mâcon',
    'Faire une demande': 'Make a request',
    'POUR QUELLE OCCASION ?': 'FOR WHICH OCCASION?',
    'Votre fête, vos invités, vos musiques.': 'Your party, your guests, your music.',
    'Le bar rien que pour votre bande.': 'The bar just for your crew.',
    "Afterwork et soirée d'entreprise": 'Afterwork and company party',
    "Pour fêter un succès ou souder l'équipe.": 'To celebrate a success or bring the team together.',
    'EVJF et EVG': 'Bachelor and bachelorette parties',
    'Enterrement de vie de jeune fille ou de garçon.': 'Celebrate the last night of freedom.',
    'Soirée dansante': 'Dance party',
    'Zouk, kizomba, bachata, kompa, afro…': 'Zouk, kizomba, bachata, kompa, afro…',
    'LES ATOUTS DU PERROQUET': 'WHY LE PERROQUET',
    'Un vrai bar à cocktails': 'A real cocktail bar',
    'Cocktails signature et sans alcool, préparés sur place.': 'Signature and alcohol-free cocktails, made on the spot.',
    'cocktails signature et sans alcool, préparés sur place.': 'signature and alcohol-free cocktails, made on the spot.',
    "L'ambiance": 'The vibe',
    'Afro vibes, amapiano, reggaeton, kizomba, zouk, reggae, rap… DJ set et concerts live.': 'Afro vibes, amapiano, reggaeton, kizomba, zouk, reggae, rap… DJ sets and live concerts.',
    'Capacité': 'Capacity',
    "Jusqu'à": 'Up to',
    'En plein centre-ville': 'Right in the town centre',
    '16 Petite Rue Franche, 71000 Mâcon.': '16 Petite Rue Franche, 71000 Mâcon, France.',
    'FORMULES ET TARIFS': 'PACKAGES AND PRICES',
    'Dites-nous ce que vous imaginez dans votre message : nous revenons vers vous avec une proposition.': 'Tell us what you have in mind in your message: we will come back to you with a proposal.',
    'VOTRE DEMANDE': 'YOUR REQUEST',
    'QUESTIONS FRÉQUENTES': 'FREQUENTLY ASKED QUESTIONS',
    'Comment privatiser Le Perroquet ?': 'How do I book Le Perroquet privately?',
    'Remplissez le formulaire ci-dessus. Le Perroquet vous recontacte pour confirmer la réservation.': 'Fill in the form above. Le Perroquet will get back to you to confirm the booking.',
    'Quand ma privatisation est-elle confirmée ?': 'When is my booking confirmed?',
    "Votre demande est d'abord en attente. Elle devient définitive quand Le Perroquet vous la confirme ; le site affiche alors « Établissement réservé » ce jour-là.": 'Your request is pending at first. It becomes final once Le Perroquet confirms it; the website then shows “Private event” on that day.',
    'Quels jours peut-on privatiser le bar ?': 'Which days can the bar be booked?',
    'Où se trouve le bar ?': 'Where is the bar?',
    'Au 16 Petite Rue Franche, 71000 Mâcon, en centre-ville.': 'At 16 Petite Rue Franche, 71000 Mâcon, in the town centre.',
    'Cocktail': 'Cocktail',
    'Privatiser le bar': 'Book the bar privately',
    'PRIVATISER LE PERROQUET': 'BOOK LE PERROQUET PRIVATELY',
    "Anniversaire, soirée entre amis, afterwork, soirée d'entreprise : le bar rien que pour vous. Envoyez votre demande, nous vous recontactons rapidement pour la confirmer.": 'Birthday, night out with friends, afterwork, company party: the whole bar just for you. Send your request and we will get back to you quickly to confirm it.',
    'Les autres jours, demandez-nous.': 'Other days: just ask.',
    'Réservation sur devis': 'Booking by quote',
    'Date souhaitée': 'Preferred date',
    'De': 'From',
    'À': 'To',
    'Nombre de personnes': 'Number of guests',
    'Occasion': 'Occasion',
    'Anniversaire': 'Birthday',
    'Soirée entre amis': 'Night out with friends',
    'Afterwork / entreprise': 'Afterwork / company',
    'Enterrement de vie de célibataire': 'Bachelor / bachelorette party',
    'Autre': 'Other',
    'Votre nom': 'Your name',
    'Votre téléphone': 'Your phone number',
    'Votre message (facultatif)': 'Your message (optional)',
    'Votre e-mail': 'Your e-mail',
    "Vous y recevrez l'accusé de réception, la confirmation et un rappel la veille.": 'You will receive the acknowledgement, the confirmation and a reminder the day before.',
    'Ex. : DJ, gâteau, cocktails à volonté…': 'E.g. DJ, cake, open cocktail bar…',
    "J'accepte que mes coordonnées soient utilisées uniquement pour répondre à ma demande.": 'I agree that my details will only be used to answer my request.',
    'Envoyer ma demande': 'Send my request',
    'Envoi…': 'Sending…',
    'DEMANDE ENVOYÉE': 'REQUEST SENT',
    "Merci ! Votre demande est bien arrivée. Le Perroquet vous recontacte rapidement pour la confirmer. La réservation n'est définitive qu'après cette confirmation.": 'Thank you! Your request has been received. Le Perroquet will get back to you quickly to confirm it. The booking is only final once confirmed.',
    'Prévenir aussi sur WhatsApp': 'Also let us know on WhatsApp',
    "Retour à l'accueil": 'Back to home',
    'Vos données servent uniquement à traiter votre demande.': 'Your data is only used to handle your request.',
    'Le bar est déjà réservé le': 'The bar is already booked on',
    'Choisissez une autre date.': 'Please choose another date.',
    'Choisissez une date à venir (dans les 12 prochains mois).': 'Choose an upcoming date (within the next 12 months).',
    'Indiquez une heure de début et de fin.': 'Enter a start and end time.',
    'Indiquez le nombre de personnes (1 à 500).': 'Enter the number of guests (1 to 500).',
    'Indiquez votre nom.': 'Enter your name.',
    'Indiquez un numéro de téléphone valide.': 'Enter a valid phone number.',
    'Indiquez une adresse e-mail valide : vous y recevrez la confirmation.': 'Enter a valid e-mail address: you will receive the confirmation there.',
    'Vous avez déjà plusieurs demandes en attente : nous vous recontactons très vite.': 'You already have several pending requests: we will get back to you very soon.',
    "Trop de demandes aujourd'hui : merci d'appeler le bar.": 'Too many requests today: please call the bar.',
    'Cochez la case pour accepter que nous utilisions vos coordonnées.': 'Tick the box to agree to us using your details.',
    "L'envoi a échoué. Réessayez ou appelez le bar.": 'Sending failed. Please try again or call the bar.',
    "Bonjour, je viens d'envoyer une demande de privatisation sur le site": 'Hello, I just sent a private booking request on the website',
    'personnes': 'guests',
    'Disponible à la réservation': 'Available for private hire',
    'dès': 'from',
    "jusqu'à": 'until',
    'Bonjour, je voudrais réserver une table au Perroquet.': 'Hello, I would like to book a table at Le Perroquet.',
    'Carte hors ligne : dernière version enregistrée.': 'Offline menu: last saved version.'
  };
  const t = (fr) => (lang === 'en' && EN[fr]) || fr;

  const CAT_EN = { cafe: 'COFFEE & TEA', 'sans-alcool': 'SOFT DRINKS', bieres: 'BEERS', aperitifs: 'APERITIFS & LIQUEURS', spiritueux: 'SPIRITS', vins: 'WINES' };
  const SEC_EN = { iles: 'ISLAND CLASSICS', tropicaux: 'TROPICAL & SUNNY', sud: 'SOUTH AMERICAN', signatures: 'SIGNATURES', 'sans-alcool': 'ALCOHOL-FREE' };
  const catTitle = (c) => (lang === 'en' && CAT_EN[c.id]) || c.titreCarte;
  const secTitle = (s) => (lang === 'en' && SEC_EN[s.id]) || s.titre;

  // Traduit les éléments marqués data-i18n (le texte français d'origine sert de clé).
  function apply(root = document) {
    document.documentElement.lang = lang;
    root.querySelectorAll('[data-i18n]').forEach((el) => {
      if (!el.dataset.fr) el.dataset.fr = el.textContent.trim();
      el.textContent = t(el.dataset.fr);
    });
    root.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    root.querySelectorAll('[data-lang]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.lang === lang);
      b.classList.toggle('on', b.dataset.lang === lang);
    });
  }
  // Numéro de version affiché sur le site : « V.majeure.mineure » (règles de Johnny, 02/12/2026) :
  // la mineure augmente de 1 à chaque mise en ligne ; la majeure ne change que sur décision de Johnny,
  // et la mineure repart alors à 1 (2.1, 2.2… puis 3.1). Sans rapport avec les ?v=N des fichiers (cache).
  const VERSION = '2.17';
  document.addEventListener('DOMContentLoaded', () => {
    const v = document.getElementById('version-site');
    if (v) v.textContent = 'V.' + VERSION;
  });
  // Numéro de version : un clic (ou Entrée) recharge la page
  function recharger(e) {
    const r = e.target.closest && e.target.closest('[data-recharger]');
    if (!r) return;
    e.preventDefault(); e.stopPropagation();
    location.reload();
  }
  document.addEventListener('click', recharger, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') recharger(e); }, true);
  // Boutons FR / EN : on mémorise le choix puis on recharge la page dans la langue choisie.
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lang]');
    if (!b || b.dataset.lang === lang) return;
    set(b.dataset.lang);
    const u = new URL(location.href);
    u.searchParams.delete('lang');
    location.replace(u.toString());
  });

  // ---------- Horaires ----------
  // Format enregistré : {"4":["18:00","01:00"], "0":["18:00","01:00","prive"]} ; clé = jour (0 dimanche … 6 samedi),
  // absent = fermé, 3e valeur « prive » = ouvert seulement sur réservation privée.
  const JOURS = { fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
  const ORDRE = [1, 2, 3, 4, 5, 6, 0];
  const jour = (d) => JOURS[lang][d];
  const min = (hhmm) => { const [h, m] = String(hhmm).split(':').map(Number); return h * 60 + (m || 0); };
  const fmt = (hhmm) => lang === 'en' ? hhmm : String(hhmm).replace(':', 'h');

  function parse(json) {
    try { const o = JSON.parse(json || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
  }
  function nowParis() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { d: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), m: Number(p.hour) * 60 + Number(p.minute) };
  }
  // Dates au format AAAA-MM-JJ (heure de Paris).
  const isoToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
  const addDays = (iso, n) => { const x = new Date(iso + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const dow = (iso) => new Date(iso + 'T12:00:00Z').getUTCDay();
  // Créneau réel d'une date : réservation confirmée (« reserve »), sinon horaire habituel :
  // « open » (ouvert au public), « dispo » (sur réservation privée, pas encore réservé), ou null (fermé).
  function effectif(h, resv, iso) {
    const r = (resv || []).find((x) => x.jour === iso);
    if (r) return { kind: 'reserve', o: r.debut, c: r.fin };
    const x = h[String(dow(iso))];
    if (!x) return null;
    return { kind: x[2] === 'prive' ? 'dispo' : 'open', o: x[0], c: x[1] };
  }
  const dedans = (x, m) => { const o = min(x.o), c = min(x.c); return m >= o && (c <= o || m < c); };

  // Renvoie { open, prive, text } ou null si aucun horaire n'est saisi.
  function status(json, resv = []) {
    const h = parse(json);
    if (!Object.keys(h).length && !resv.length) return null;
    const { m } = nowParis();
    const td = isoToday();
    const msg = (x) => x.kind === 'reserve'
      ? { open: false, prive: true, text: `${t('Établissement réservé')} · ${t("jusqu'à")} ${fmt(x.c)}` }
      : { open: true, text: `${t('Ouvert')} · ${t('ferme à')} ${fmt(x.c)}` };
    // Créneau de la veille qui déborde après minuit.
    const ey = effectif(h, resv, addDays(td, -1));
    if (ey && ey.kind !== 'dispo' && min(ey.c) <= min(ey.o) && m < min(ey.c)) return msg(ey);
    const e = effectif(h, resv, td);
    if (e && e.kind !== 'dispo' && dedans(e, m)) return msg(e);
    if (e && e.kind === 'reserve' && m < min(e.o)) return { open: false, prive: true, text: `${t('Établissement réservé')} · ${t('dès')} ${fmt(e.o)}` };
    if (e && e.kind === 'dispo' && (m < min(e.o) || dedans(e, m))) return { open: false, prive: true, text: t('Disponible à la réservation') };
    for (let k = 0; k <= 7; k++) {
      const iso = addDays(td, k), x = effectif(h, resv, iso);
      if (!x || x.kind !== 'open' || (k === 0 && m >= min(x.o))) continue;
      const quand = k === 0 ? t("ouvre aujourd'hui à") : k === 1 ? t('ouvre demain à') : `${t('ouvre')} ${jour(dow(iso))} ${t('à')}`;
      return { open: false, text: `${t('Fermé')} · ${quand} ${fmt(x.o)}` };
    }
    return { open: false, text: t('Fermé') };
  }
  // Liste lundi → dimanche (prochaine occurrence de chaque jour) pour affichage.
  function lines(json, resv = []) {
    const h = parse(json);
    const td = isoToday(), d0 = dow(td);
    const loc = lang === 'en' ? 'en-GB' : 'fr-FR';
    return ORDRE.map((d) => {
      const iso = addDays(td, (d - d0 + 7) % 7);
      const x = effectif(h, resv, iso);
      const hours = x ? `${fmt(x.o)} – ${fmt(x.c)}` : '';
      let label = jour(d), value = t('fermé');
      if (x && x.kind === 'reserve') {
        label += ' ' + new Date(iso + 'T12:00:00').toLocaleDateString(loc, { day: 'numeric', month: 'short' });
        value = `${t('Établissement réservé')} · ${hours}`;
      } else if (x && x.kind === 'dispo') value = t('Disponible à la réservation');
      else if (x) value = hours;
      return { d, label, value, prive: !!x && x.kind !== 'open', today: iso === td };
    });
  }

  return { version: VERSION, lang, t, apply, catTitle, secTitle, status, lines, parse, ORDRE, JOURS };
})();
