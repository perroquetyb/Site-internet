// Onglet « Stats » de l'espace gérant : visites du site, avec historique illimité (table stats_jour).
window.Stats = (() => {
  const $ = (id) => document.getElementById(id);
  const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const MOIS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const PAGES = { '/': 'Accueil', '/boissons': 'Carte', '/cocktails': 'Carte (cocktails)', '/soirees': 'Soirées & cours', '/privatisation': 'Privatiser le bar',
    '/mentions-legales': 'Mentions légales', '/admin': 'Espace gérant', '/chevalet': 'Chevalet' };
  const APPAREILS = { mobile: 'Téléphone', desktop: 'Ordinateur', tablet: 'Tablette' };
  const source = (h) => {
    if (h === 'direct') return 'Accès direct (QR code, favori, adresse tapée)';
    if (/google\./.test(h)) return 'Google';
    if (/instagram\.com/.test(h)) return 'Instagram';
    if (/facebook\.com|fb\.com/.test(h)) return 'Facebook';
    if (/bing\.com/.test(h)) return 'Bing';
    if (/whatsapp/.test(h)) return 'WhatsApp';
    return h;
  };
  const iso = (d) => d.toISOString().slice(0, 10);
  const auj = () => new Date(Api.today() + 'T12:00:00Z');
  const ajout = (d, n) => { const x = new Date(d); x.setUTCDate(x.getUTCDate() + n); return x; };
  let lignes = [], charge = false;

  // Période choisie → { debut, fin, titre }
  function periode() {
    const p = $('st-periode').value, v = $('st-choix').value, a = auj();
    if (p === '7') return { debut: iso(ajout(a, -6)), fin: iso(a), titre: '7 derniers jours' };
    if (p === '30') return { debut: iso(ajout(a, -29)), fin: iso(a), titre: '30 derniers jours' };
    if (p === 'mois') {
      const [y, m] = v.split('-').map(Number);
      return { debut: `${v}-01`, fin: iso(new Date(Date.UTC(y, m, 0, 12))), titre: `${MOIS_LONG[m - 1]} ${y}` };
    }
    if (p === 'annee') return { debut: `${v}-01-01`, fin: `${v}-12-31`, titre: `Année ${v}` };
    return { debut: '2000-01-01', fin: iso(a), titre: 'Depuis le début' };
  }
  const anPrecedent = (d) => `${Number(d.slice(0, 4)) - 1}${d.slice(4)}`;

  function remplirChoix() {
    const p = $('st-periode').value, sel = $('st-choix');
    const jours = lignes.map((l) => l.jour).sort();
    const ici = Api.today();
    if (p === 'mois') {
      const set = new Set(jours.map((j) => j.slice(0, 7))); set.add(ici.slice(0, 7));
      sel.innerHTML = [...set].sort().reverse().map((m) => { const [y, mo] = m.split('-'); return `<option value="${m}">${MOIS_LONG[+mo - 1]} ${y}</option>`; }).join('');
    } else if (p === 'annee') {
      const set = new Set(jours.map((j) => j.slice(0, 4))); set.add(ici.slice(0, 4));
      sel.innerHTML = [...set].sort().reverse().map((y) => `<option value="${y}">${y}</option>`).join('');
    }
    sel.hidden = !(p === 'mois' || p === 'annee');
    $('st-comparer-l').hidden = p === 'tout';
  }

  const total = (ls, cle) => ls.reduce((s, l) => s + (Number(l[cle]) || 0), 0);
  function cumul(ls, cle) {
    const o = {};
    for (const l of ls) for (const [k, n] of Object.entries(l[cle] || {})) o[k] = (o[k] || 0) + Number(n || 0);
    return o;
  }
  const variation = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null);
  const fmt = (n) => Number(n).toLocaleString('fr-FR');

  function liste(titre, obj, libelle) {
    const fus = {};
    for (const [k, n] of Object.entries(obj)) { const l = libelle(k); fus[l] = (fus[l] || 0) + n; }
    const top = Object.entries(fus).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const max = top.length ? top[0][1] : 1, somme = Object.values(fus).reduce((s, n) => s + n, 0) || 1;
    return `<div class="st-bloc"><h3>${titre}</h3>${top.length ? top.map(([k, n]) => `<div class="st-ligne">
      <span class="st-nom">${esc(k)}</span><span class="st-val">${fmt(n)} · ${Math.round((n / somme) * 100)} %</span>
      <span class="st-barre"><i style="width:${Math.max(3, (n / max) * 100)}%"></i></span></div>`).join('') : '<p class="st-vide">Pas encore de données.</p>'}</div>`;
  }

  // Courbe en barres : par jour (≤ 62 jours) ou par mois.
  function graphe(ls, per) {
    // « Depuis le début » : on part du premier jour enregistré.
    const debut = per.debut === '2000-01-01' && ls.length ? ls[0].jour : per.debut;
    const parJour = (new Date(per.fin) - new Date(debut)) / 864e5 <= 62;
    const groupes = {};
    if (parJour) {
      for (let d = new Date(debut + 'T12:00:00Z'); iso(d) <= per.fin; d = ajout(d, 1)) groupes[iso(d)] = 0;
      for (const l of ls) if (l.jour in groupes) groupes[l.jour] += l.visites;
    } else {
      for (const l of ls) { const m = l.jour.slice(0, 7); groupes[m] = (groupes[m] || 0) + l.visites; }
    }
    const cles = Object.keys(groupes).sort();
    if (!cles.length) return '';
    const max = Math.max(1, ...cles.map((k) => groupes[k]));
    const w = 100 / cles.length;
    const lab = (k) => parJour ? `${+k.slice(8)} ${MOIS[+k.slice(5, 7) - 1]}` : `${MOIS[+k.slice(5, 7) - 1]} ${k.slice(2, 4)}`;
    const pas = Math.ceil(cles.length / 6);
    return `<div class="st-graphe" role="img" aria-label="Visites ${parJour ? 'par jour' : 'par mois'}">
      <svg viewBox="0 0 100 40" preserveAspectRatio="none">${cles.map((k, i) => {
        const h = (groupes[k] / max) * 38;
        return `<rect x="${i * w + w * 0.15}" y="${40 - h}" width="${w * 0.7}" height="${h}" rx="0.6"><title>${lab(k)} : ${fmt(groupes[k])} visites</title></rect>`;
      }).join('')}</svg>
      <div class="st-axe">${cles.map((k, i) => `<span style="left:${i * w + w / 2}%">${i % pas === 0 ? esc(lab(k)) : ''}</span>`).join('')}</div>
      <p class="st-legende">Visites ${parJour ? 'par jour' : 'par mois'} · touchez une barre pour le détail</p></div>`;
  }

  function afficher() {
    const per = periode();
    const ls = lignes.filter((l) => l.jour >= per.debut && l.jour <= per.fin).sort((a, b) => a.jour.localeCompare(b.jour));
    const comp = $('st-comparer').checked && $('st-periode').value !== 'tout';
    const lsAvant = comp ? lignes.filter((l) => l.jour >= anPrecedent(per.debut) && l.jour <= anPrecedent(per.fin)) : [];
    const v = total(ls, 'visites'), pv = total(ls, 'pages_vues');
    const vA = total(lsAvant, 'visites'), pvA = total(lsAvant, 'pages_vues');
    const badge = (a, b) => { const x = variation(a, b); return comp ? `<span class="st-var ${x === null ? '' : x >= 0 ? 'up' : 'down'}">${x === null ? 'pas de chiffre l\'an dernier' : (x >= 0 ? '+' : '') + x + ' % vs an dernier'}</span>` : ''; };
    $('st-contenu').innerHTML = `
      <h3 class="st-titre">${esc(per.titre)}</h3>
      <div class="st-kpis">
        <div class="st-kpi"><b>${fmt(v)}</b><span>visites</span>${badge(v, vA)}</div>
        <div class="st-kpi"><b>${fmt(pv)}</b><span>pages vues</span>${badge(pv, pvA)}</div>
      </div>
      ${ls.length ? graphe(ls, per) : '<p class="st-vide">Aucune visite enregistrée sur cette période.</p>'}
      ${liste('Pages les plus vues', cumul(ls, 'pages'), (k) => PAGES[k] || k)}
      ${liste('D\'où viennent les visiteurs', cumul(ls, 'sources'), source)}
      ${liste('Appareils', cumul(ls, 'appareils'), (k) => APPAREILS[k] || k)}
      ${liste('Pays', cumul(ls, 'pays'), (k) => k)}`;
  }

  async function charger(force) {
    if (charge && !force) return afficher();
    $('st-contenu').innerHTML = '<p class="st-vide">Chargement…</p>';
    try {
      lignes = await Api.statsJours();
      charge = true;
      const dern = lignes.map((l) => l.maj_le).sort().pop();
      $('st-maj').textContent = dern ? `Dernière mise à jour : ${new Date(dern).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}. Les chiffres se mettent à jour chaque nuit.` : 'Les chiffres se mettent à jour chaque nuit.';
      remplirChoix();
      afficher();
    } catch (err) {
      console.error(err);
      $('st-contenu').innerHTML = `<p class="st-vide">Statistiques indisponibles : ${esc(err.message || err)}</p>`;
    }
  }

  function init() {
    $('st-periode').addEventListener('change', () => { remplirChoix(); afficher(); });
    $('st-choix').addEventListener('change', afficher);
    $('st-comparer').addEventListener('change', afficher);
    $('st-actualiser').addEventListener('click', async () => {
      $('st-actualiser').disabled = true;
      $('st-maj').textContent = 'Mise à jour en cours…';
      try { await Api.actualiserStats(); await new Promise((r) => setTimeout(r, 6000)); } catch (e) { console.error(e); }
      $('st-actualiser').disabled = false;
      charger(true);
    });
  }
  return { init, charger };
})();
