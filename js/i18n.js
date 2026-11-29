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
    'Sur réservation privée': 'Private booking only',
    'Réservation privée': 'Private booking',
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
    root.querySelectorAll('[data-lang]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.lang === lang);
      b.classList.toggle('on', b.dataset.lang === lang);
    });
  }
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
  // Renvoie { open, prive, text } ou null si aucun horaire n'est saisi.
  function status(json) {
    const h = parse(json);
    if (!Object.keys(h).length) return null;
    const { d, m } = nowParis();
    const slot = (day) => h[String(day)];
    const pub = (day) => { const x = slot(day); return x && x[2] !== 'prive' ? x : null; };
    const now = (x) => x[2] === 'prive'
      ? { open: false, prive: true, text: `${t('Sur réservation privée')} · ${t("jusqu'à")} ${fmt(x[1])}` }
      : { open: true, text: `${t('Ouvert')} · ${t('ferme à')} ${fmt(x[1])}` };
    const y = (d + 6) % 7;
    const sy = slot(y);
    if (sy && min(sy[1]) <= min(sy[0]) && m < min(sy[1])) return now(sy);
    const s = slot(d);
    if (s) {
      const o = min(s[0]), c = min(s[1]);
      if (m >= o && (c <= o || m < c)) return now(s);
    }
    const ps = pub(d);
    if (ps && m < min(ps[0])) return { open: false, text: `${t('Fermé')} · ${t("ouvre aujourd'hui à")} ${fmt(ps[0])}` };
    for (let k = 1; k <= 7; k++) {
      const nd = (d + k) % 7, ns = pub(nd);
      if (ns) return { open: false, text: `${t('Fermé')} · ${k === 1 ? t('ouvre demain à') : `${t('ouvre')} ${jour(nd)} ${t('à')}`} ${fmt(ns[0])}` };
    }
    return { open: false, text: t('Fermé') };
  }
  // Liste lundi → dimanche pour affichage.
  function lines(json) {
    const h = parse(json);
    return ORDRE.map((d) => {
      const x = h[String(d)];
      const hours = x ? `${fmt(x[0])} – ${fmt(x[1])}` : '';
      const prive = !!x && x[2] === 'prive';
      return { d, label: jour(d), prive, value: !x ? t('fermé') : prive ? `${t('Réservation privée')} · ${hours}` : hours, today: d === nowParis().d };
    });
  }

  return { lang, t, apply, catTitle, secTitle, status, lines, parse, ORDRE, JOURS };
})();
