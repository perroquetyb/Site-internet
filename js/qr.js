// QR codes (bibliothèque qrcode-generator).
window.Qr = (() => {
  if (window.qrcode && qrcode.stringToBytesFuncs) qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

  const escWifi = (s) => String(s || '').replace(/([\\;,:"])/g, '\\$1');

  function wifiString(ssid, pwd, sec) {
    if (sec === 'nopass') return `WIFI:T:nopass;S:${escWifi(ssid)};;`;
    // WPA3 est compris par les téléphones récents sous la valeur WPA.
    return `WIFI:T:WPA;S:${escWifi(ssid)};P:${escWifi(pwd)};;`;
  }

  function siteUrl() {
    const cfg = window.PERROQUET_CONFIG || {};
    if (cfg.siteUrl) return cfg.siteUrl;
    return location.href.replace(/[^/]*([?#].*)?$/, '');
  }

  // Logo du perroquet au centre : correction d'erreur maximale (H, 30 %) et zone centrale
  // verticale (à la forme du perroquet) d'environ 8 % du code laissée libre.
  const LOGO = 'img/logo.png'; // 285 × 670 px
  const impair = (x, n) => (x % 2 !== n % 2 ? x + 1 : x);
  function svg(text, label, avecLogo = true) {
    const qr = qrcode(0, avecLogo ? 'H' : 'M');
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    // Zone libre : un rectangle centré, aligné sur les modules.
    const zw = avecLogo ? impair(Math.round(n * 0.21), n) : 0;
    const zh = avecLogo ? impair(Math.round(n * 0.39), n) : 0;
    const x0 = (n - zw) / 2, y0 = (n - zh) / 2;
    let d = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (zw && r >= y0 && r < y0 + zh && c >= x0 && c < x0 + zw) continue;
        if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
      }
    }
    let logo = '';
    if (zw) {
      const m = 0.5, pw = zw - 2 * m, ph = zh - 2 * m; // pastille foncée avec une marge claire autour
      let h = ph * 0.9, w = h * 285 / 670;
      if (w > pw * 0.86) { w = pw * 0.86; h = w * 670 / 285; }
      logo = `<rect x="${x0 + m}" y="${y0 + m}" width="${pw}" height="${ph}" rx="${pw * 0.3}" fill="#1f140e" shape-rendering="geometricPrecision"/>`
        + `<image href="${LOGO}" x="${n / 2 - w / 2}" y="${n / 2 - h / 2}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;
    }
    return `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="${esc(label)}" shape-rendering="crispEdges"><path fill="#1f140e" d="${d}"/>${logo}</svg>`;
  }

  return { wifiString, siteUrl, svg };
})();
