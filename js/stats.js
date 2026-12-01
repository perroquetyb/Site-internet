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

  const COULEURS = ['#e8c47e', '#9fd49a', '#8fb8e8', '#e89f8f', '#c9a0e8', '#bfae93'];
  const TUILES = ['#e8c47e', '#d9b46c', '#c49a55', '#a8834a', '#8d6d3f', '#735832'];
  // Regroupe par libellé et trie (du plus grand au plus petit)
  function trier(obj, libelle) {
    const fus = {};
    for (const [k, n] of Object.entries(obj)) { const l = libelle(k); fus[l] = (fus[l] || 0) + n; }
    return Object.entries(fus).sort((a, b) => b[1] - a[1]);
  }
  const somme = (rows) => rows.reduce((s, r) => s + r[1], 0) || 1;
  const pc = (n, t) => Math.round((n / t) * 100);
  const vide = '<p class="st-vide">Pas encore de données.</p>';
  const carte = (titre, contenu) => `<div class="st-carte"><h3>${titre}</h3>${contenu}</div>`;

  // Anneau + légende (4 plus grands, le reste en « Autres »)
  function anneau(rows, icone = () => '') {
    if (!rows.length) return vide;
    const t = somme(rows);
    const top = rows.slice(0, 4);
    const reste = rows.slice(4).reduce((s, r) => s + r[1], 0);
    if (reste) top.push(['Autres', reste]);
    const ecart = top.length > 1 ? 0.8 : 0;
    let dec = 25;
    const arcs = top.map(([, n], i) => {
      const part = (n / t) * 100;
      const a = `<circle cx="21" cy="21" r="15.9" fill="none" stroke="${COULEURS[i]}" stroke-width="6" stroke-dasharray="${Math.max(part - ecart, 0.5).toFixed(2)} ${(100 - part + ecart).toFixed(2)}" stroke-dashoffset="${dec.toFixed(2)}"/>`;
      dec -= part; return a;
    }).join('');
    return `<div class="st-duo"><svg viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="15.9" fill="none" stroke="rgba(217,180,108,.12)" stroke-width="6"/>${arcs}
      <text x="21" y="24" text-anchor="middle">${pc(top[0][1], t)}%</text></svg>
      <div class="st-leg">${top.map(([k, n], i) => `<div><i style="background:${COULEURS[i]}"></i><span>${icone(k)}${esc(k)}</span><b>${fmt(n)} · ${pc(n, t)} %</b></div>`).join('')}</div></div>`;
  }

  // Tuiles proportionnelles (6 pages les plus vues)
  function tuiles(rows) {
    if (!rows.length) return vide;
    const t = somme(rows);
    const tailles = [[3, 2], [3, 1], [3, 1], [2, 1], [2, 1], [2, 1]];
    return `<div class="st-tuiles">${rows.slice(0, 6).map(([k, n], i) => `<div${i >= 3 ? ' class="clair"' : ''} style="grid-column:span ${tailles[i][0]};grid-row:span ${tailles[i][1]};background:${TUILES[i]}" title="${esc(k)} : ${fmt(n)} (${pc(n, t)} %)">
      <span>${esc(k)}</span><b>${fmt(n)} <small>${pc(n, t)} %</small></b></div>`).join('')}</div>
      ${rows.length > 6 ? `<p class="st-autres">Puis : ${rows.slice(6, 12).map(([k, n]) => `${esc(k)} ${fmt(n)}`).join(' · ')}</p>` : ''}`;
  }

  // Pays : pastilles avec drapeau
  const drapeau = (c) => /^[A-Z]{2}$/.test(c) ? String.fromCodePoint(...[...c].map((x) => 0x1F1E6 + x.charCodeAt(0) - 65)) : '🌍';
  let nomsPays = null; try { nomsPays = new Intl.DisplayNames(['fr'], { type: 'region' }); } catch (e) { nomsPays = null; }
  const nomPays = (k) => { try { return nomsPays && /^[A-Z]{2}$/.test(k) ? nomsPays.of(k) : k; } catch (e) { return k; } };
  function pays(rows) {
    if (!rows.length) return vide;
    return `<div class="st-pays">${rows.slice(0, 12).map(([k, n]) => `<span>${drapeau(k)} ${esc(nomPays(k))} <b>${fmt(n)}</b></span>`).join('')}</div>`;
  }

  // Courbe des visites : par jour (≤ 62 jours) ou par mois. Toucher la courbe affiche le détail.
  function graphe(ls, per) {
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
    if (!cles.length) return { svg: '', meilleur: null };
    const max = Math.max(1, ...cles.map((k) => groupes[k]));
    const lab = (k) => parJour ? `${+k.slice(8)} ${MOIS[+k.slice(5, 7) - 1]}` : `${MOIS[+k.slice(5, 7) - 1]} ${k.slice(2, 4)}`;
    const n = cles.length, W = 300, H = 70;
    const x = (i) => n === 1 ? W / 2 : (i / (n - 1)) * (W - 8) + 4;
    const y = (v) => H - 3 - (v / max) * (H - 10);
    const pts = cles.map((k, i) => [x(i), y(groupes[k])]);
    const ligne = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const meilleur = cles.reduce((b, k) => (groupes[k] > groupes[b] ? k : b), cles[0]);
    const im = cles.indexOf(meilleur);
    const pas = Math.ceil(n / 5);
    const svg = `<div class="st-courbe" role="img" aria-label="Visites ${parJour ? 'par jour' : 'par mois'}">
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="st-deg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8c47e" stop-opacity=".55"/><stop offset="1" stop-color="#e8c47e" stop-opacity="0"/></linearGradient></defs>
        <path d="${ligne} L${pts[n - 1][0].toFixed(1)} ${H} L${pts[0][0].toFixed(1)} ${H}Z" fill="url(#st-deg)"/>
        <path d="${ligne}" fill="none" stroke="#e8c47e" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
        ${cles.map((k, i) => `<rect x="${(x(i) - W / n / 2).toFixed(1)}" y="0" width="${(W / n).toFixed(1)}" height="${H}" fill="transparent" data-det="${esc(lab(k))} : ${fmt(groupes[k])} visite${groupes[k] > 1 ? 's' : ''}"><title>${esc(lab(k))} : ${fmt(groupes[k])} visites</title></rect>`).join('')}
      </svg>
      ${groupes[meilleur] ? `<span class="st-point" style="left:${((pts[im][0] / W) * 100).toFixed(2)}%;top:${((pts[im][1] / H) * 80).toFixed(1)}px"></span>` : ''}
      <div class="st-axe">${cles.map((k, i) => i % pas === 0 ? `<span style="left:${((x(i) / W) * 100).toFixed(2)}%">${esc(lab(k))}</span>` : '').join('')}</div></div>`;
    return { svg, meilleur: groupes[meilleur] ? `${parJour ? 'Meilleur jour' : 'Meilleur mois'} : ${lab(meilleur)} (${fmt(groupes[meilleur])}) · touchez la courbe pour le détail` : null };
  }

  function afficher() {
    const per = periode();
    const ls = lignes.filter((l) => l.jour >= per.debut && l.jour <= per.fin).sort((a, b) => a.jour.localeCompare(b.jour));
    const comp = $('st-comparer').checked && $('st-periode').value !== 'tout';
    const lsAvant = comp ? lignes.filter((l) => l.jour >= anPrecedent(per.debut) && l.jour <= anPrecedent(per.fin)) : [];
    const v = total(ls, 'visites'), pv = total(ls, 'pages_vues');
    const vA = total(lsAvant, 'visites'), pvA = total(lsAvant, 'pages_vues');
    const badge = (a, b) => { const x = variation(a, b); return comp ? `<span class="st-var ${x === null ? '' : x >= 0 ? 'up' : 'down'}">${x === null ? 'pas de chiffre l\'an dernier' : (x >= 0 ? '▲ +' : '▼ ') + x + ' % vs an dernier'}</span>` : ''; };
    const app = trier(cumul(ls, 'appareils'), (k) => APPAREILS[k] || k);
    const tel = app.find(([k]) => k === 'Téléphone');
    const g = graphe(ls, per);
    $('st-contenu').innerHTML = `
      <div class="st-hero">
        <small>Visites · ${esc(per.titre)}</small>
        <b class="st-grand">${fmt(v)}</b>${badge(v, vA)}
        <em id="st-detail">${g.meilleur ? esc(g.meilleur) : 'Aucune visite enregistrée sur cette période.'}</em>
        ${g.svg}
      </div>
      <div class="st-kpis">
        <div class="st-kpi"><b>${fmt(pv)}</b><span>pages vues</span>${badge(pv, pvA)}</div>
        <div class="st-kpi"><b>${v ? (pv / v).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : '0'}</b><span>pages / visite</span></div>
        <div class="st-kpi"><b>${tel ? pc(tel[1], somme(app)) : 0} %</b><span>sur téléphone</span></div>
      </div>
      ${carte('D\'où viennent les visiteurs', anneau(trier(cumul(ls, 'sources'), source)))}
      ${carte('Pages les plus vues', tuiles(trier(cumul(ls, 'pages'), (k) => PAGES[k] || k)))}
      ${carte('Appareils', anneau(app, (k) => ({ 'Téléphone': '📱 ', 'Ordinateur': '💻 ', 'Tablette': '📲 ' }[k] || '')))}
      ${carte('Pays', pays(trier(cumul(ls, 'pays'), (k) => k)))}`;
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
    $('st-contenu').addEventListener('click', (e) => { const r = e.target.closest('[data-det]'); if (r && $('st-detail')) $('st-detail').textContent = r.dataset.det; });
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
