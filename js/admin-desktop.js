// Espace gérant, version ordinateur (V2) : regroupe chaque rubrique (un titre et ses champs) dans une carte,
// pour les mettre côte à côte (mise en page dans admin-desktop.css). Rien n'est fait sur téléphone.
// Les éléments sont déplacés, pas recréés : identifiants et écouteurs restent intacts.
(() => {
  const LARGE = matchMedia('(min-width: 1024px)');
  const PANNEAUX = ['panel-infos', 'panel-ambiance', 'panel-wifi', 'panel-aide'];
  let fait = false;

  // Boutons « Enregistrer… » et messages d'état : ils restent hors des cartes, sur toute la largeur.
  const horsCarte = (e) => e.tagName === 'BUTTON' && /^save|^backup/.test(e.id || '') ? true
    : e.classList.contains('note') && e.getAttribute('role') === 'status';

  // Wifi : le bouton reste dans sa carte, pour que réglages et aperçu du chevalet soient côte à côte.
  const GARDER_BOUTONS = ['panel-wifi'];

  function grouper(panneau) {
    const garder = GARDER_BOUTONS.includes(panneau.id);
    let carte = null;
    for (const e of [...panneau.children]) {
      if (e.tagName === 'H2') {
        carte = document.createElement('div');
        carte.className = 'v2-carte';
        e.before(carte);
        carte.append(e);
      } else if (!garder && horsCarte(e)) {
        carte = null;
      } else if (carte) {
        carte.append(e);
      }
    }
    panneau.classList.add('v2-cartes');
  }

  function miseEnPage() {
    if (fait) return;
    fait = true;
    PANNEAUX.forEach((id) => { const p = document.getElementById(id); if (p) grouper(p); });
  }

  function init() {
    if (LARGE.matches) miseEnPage();
    // Fenêtre rétrécie après regroupement : on recharge pour retrouver exactement la version téléphone.
    let minuteur = 0;
    LARGE.addEventListener('change', () => {
      clearTimeout(minuteur);
      if (LARGE.matches) miseEnPage();
      else if (fait) minuteur = setTimeout(() => location.reload(), 400);
    });
    addEventListener('beforeunload', () => clearTimeout(minuteur));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
