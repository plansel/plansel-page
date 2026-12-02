/* Besucherzähler ohne Cookies und ohne Speicher im Browser. Meldet nur Seite und verweisende Website an /api/hit.
   Zählt nur auf plansel.com und plansel.vercel.app (auch plansel02/plansel-page), nicht in der lokalen Vorschau. */
(function () {
  try {
    if (!/(^|\.)plansel\.com$|^plansel(02|-page)?\.vercel\.app$/.test(location.hostname) || navigator.webdriver) return;
    var r = "";
    try { var u = new URL(document.referrer); if (u.hostname !== location.hostname) r = u.hostname.toLowerCase(); } catch (e) {}
    fetch("/api/hit", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ r: r, p: location.pathname }) }).catch(function () {});
  } catch (e) {}
})();
