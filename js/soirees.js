// Page « Soirées & cours de danse » : programme, affiches, photos et lien d'inscription.
(async () => {
  const $ = (id) => document.getElementById(id);
  I18N.apply();
  let infos = {}, events = [];
  try { [infos, events] = await Promise.all([Api.infos(), Api.evenements()]); } catch (e) { /* page lisible sans données */ }

  // Affiches en cours (comme sur l'accueil), puis la liste des soirées.
  let affs = [];
  try { affs = JSON.parse(infos.affiches || '[]') || []; } catch (e) { affs = []; }
  if (!affs.length && infos.affiche) affs = [{ url: infos.affiche, fin: infos.affiche_fin || '' }];
  affs = affs.filter((a) => a.url && (!a.fin || a.fin >= Api.today())).map((a) => ({ url: a.url, legende: '' }));
  if (Paquet.afficher($('affiches'), affs.map((a, k) => ({ url: a.url, alt: `${I18N.t('Affiche des soirées du Perroquet')}${affs.length > 1 ? ' ' + (k + 1) : ''}` })))) $('affiches').hidden = false;

  if (!Agenda.afficher($('events'), events)) $('vide').hidden = false;

  // Lien d'inscription aux Jeudis Tropicaux, saisi par le gérant (onglet Infos).
  const url = String(infos.resa_soirees_url || '').trim();
  if (/^https:\/\//.test(url)) {
    $('inscription').href = url;
    $('inscription').hidden = false;
    $('cta').textContent = I18N.t('Réserver ma place');
    $('cta').href = url;
    $('cta').target = '_blank';
    $('cta').rel = 'noopener';
  }

  if (Galerie.afficher($('galerie'), Galerie.lire(infos))) { $('galerie').hidden = false; $('t-gal').hidden = false; }
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
