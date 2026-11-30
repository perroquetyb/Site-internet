// Bouton « Installer » : ajoute le site sur l'écran d'accueil comme une application.
// - Android / ordinateur (Chrome, Edge, Samsung Internet) : vraie fenêtre d'installation du téléphone.
// - iPhone / iPad : Apple ne permet pas d'installer depuis un bouton → petit guide en 2 étapes.
// - Autres navigateurs : guide « menu du navigateur → Installer / Ajouter à l'écran d'accueil ».
// - Déjà installé (ouvert depuis l'icône) : le bouton disparaît.
window.Installer = (() => {
  const { t } = window.I18N || { t: (x) => x };
  const bouton = document.getElementById('installer');
  const installe = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let invite = null;

  if (!bouton) return {};
  if (installe()) { bouton.hidden = true; return {}; }

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invite = e; });
  window.addEventListener('appinstalled', () => { bouton.hidden = true; invite = null; fermer(); });

  const PARTAGER = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11v9h12v-9"/></svg>';
  const AJOUTER = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#202124" stroke-width="2" stroke-linecap="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  const MENU = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#202124"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';

  let feuille = null;
  function guide(mode) {
    if (!feuille) {
      feuille = document.createElement('div');
      feuille.className = 'feuille';
      feuille.setAttribute('role', 'dialog');
      feuille.setAttribute('aria-modal', 'true');
      feuille.setAttribute('aria-labelledby', 'inst-t');
      document.body.appendChild(feuille);
      feuille.addEventListener('click', (e) => { if (e.target === feuille || e.target.closest('[data-fermer]')) fermer(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && feuille && !feuille.hidden) fermer(); });
    }
    const etapes = mode === 'ios'
      ? [[PARTAGER, t("Touchez l'icône <b>Partager</b>, en bas de l'écran (en haut sur iPad).")], [AJOUTER, t("Choisissez <b>« Sur l'écran d'accueil »</b>, puis <b>Ajouter</b>.")]]
      : [[MENU, t('Ouvrez le <b>menu</b> du navigateur (les trois points ⋮).')], [AJOUTER, t("Choisissez <b>« Installer l'application »</b> ou <b>« Ajouter à l'écran d'accueil »</b>.")]];
    feuille.innerHTML = `<div class="feuille-boite">
      <div class="feuille-tete"><img src="img/icon-192.png" alt="" width="52" height="52"><div><b id="inst-t">${t('Installer Le Perroquet')}</b><span>${t("Sur l'écran d'accueil de votre téléphone")}</span></div>
        <button class="feuille-x" type="button" data-fermer aria-label="${t('Fermer')}">×</button></div>
      <ol class="etapes">${etapes.map(([ico, txt], k) => `<li><span class="n">${k + 1}</span><span class="pict" aria-hidden="true">${ico}</span><span>${txt}</span></li>`).join('')}</ol>
      ${mode === 'ios' ? `<div class="fleche">${t("↓ L'icône Partager est en bas de Safari ↓")}</div>` : ''}
    </div>`;
    feuille.hidden = false;
    feuille.querySelector('[data-fermer]').focus();
  }
  function fermer() { if (feuille) { feuille.hidden = true; bouton.focus(); } }

  bouton.hidden = false;
  bouton.addEventListener('click', async () => {
    if (invite) {
      invite.prompt();
      try { const r = await invite.userChoice; if (r.outcome === 'accepted') bouton.hidden = true; } catch (e) { /* fenêtre fermée */ }
      invite = null;
      return;
    }
    guide(ios ? 'ios' : 'autre');
  });
  return { guide, fermer };
})();
