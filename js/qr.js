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

  function svg(text, label) {
    const qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    }
    return `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="${esc(label)}" shape-rendering="crispEdges"><path fill="#1f140e" d="${d}"/></svg>`;
  }

  return { wifiString, siteUrl, svg };
})();
