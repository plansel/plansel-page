/* Weinwelt, Seite 05: Besucher von plansel.com. Daten: /api/stats (api/stats.js).
   Ohne Verbindung (lokale Vorschau) erscheinen Beispielzahlen mit Hinweis. */
const el = document.getElementById("ww-besucher");
const lang = document.documentElement.lang || "de";
const fmt = n => Number(n || 0).toLocaleString("de-DE");
const land = (() => { try { const d = new Intl.DisplayNames([lang], { type: "region" }); return c => d.of(c) || c; } catch { return c => c; } })();

/* Mittelpunkte der Länder (Breite, Länge) für die Karte */
const LL = { PT:[39.5,-8],ES:[40.2,-3.6],FR:[46.6,2.4],DE:[51.1,10.4],GB:[54,-2.5],IE:[53.2,-8],NL:[52.2,5.5],BE:[50.6,4.6],LU:[49.8,6.1],CH:[46.8,8.2],AT:[47.6,14.1],IT:[42.8,12.6],PL:[52,19.4],CZ:[49.8,15.5],DK:[56,10],SE:[62,15],NO:[61,9],FI:[64,26],RU:[58,60],UA:[49,31],GR:[39,22],RO:[46,25],HU:[47.2,19.4],HR:[45.1,15.5],SK:[48.7,19.7],SI:[46.1,14.9],BG:[42.7,25.5],RS:[44,21],TR:[39,35],IL:[31.4,35],AE:[24,54],SA:[24,45],EG:[26.8,30],MA:[31.8,-7],ZA:[-29,25],AO:[-12.3,17.5],MZ:[-18,35],CV:[16,-24],NG:[9,8],KE:[0,38],US:[39.8,-98.6],CA:[56,-106],MX:[23.6,-102.5],BR:[-10,-52],AR:[-34,-64],CL:[-33,-71],UY:[-32.8,-56],CO:[4,-73],PE:[-9,-75],VE:[7,-66],CN:[35,104],JP:[36,138],KR:[36.5,128],IN:[22,79],SG:[1.35,103.8],HK:[22.3,114.2],TW:[23.7,121],TH:[15,101],VN:[16,107],ID:[-2.5,118],PH:[12.8,122],AU:[-25,134],NZ:[-41,174] };
const X = lon => (lon + 180) * 2, Y = lat => (83 - lat) * 2;

const DEMO = {
  demo: true, online: 7, heute: 128, gestern: 116, woche: 842, monat: 3715, jahr: 42680, gesamt: 68250,
  laender: [["PT",1240],["DE",860],["BR",410],["ES",220],["FR",180],["GB",160],["US",150],["CH",120],["NL",90],["AO",70],["PL",60],["IT",55],["CN",40],["CA",30],["JP",25],["MZ",22],["AU",20],["ZA",18],["AR",15]],
  verweise: [["google.com",1820],["bing.com",210],["instagram.com",190],["facebook.com",150],["linkedin.com",85],["chatgpt.com",45],["vivino.com",30],["duckduckgo.com",28],["de.wikipedia.org",12]],
  zuletzt: [{h:"google.com",p:"/de/index4.html",m:2},{h:"instagram.com",p:"/de/index.html",m:9},{h:"vivino.com",p:"/pt/index.html",m:26},{h:"linkedin.com",p:"/en/index3.html",m:58},{h:"chatgpt.com",p:"/de/index2.html",m:95}],
};

const art = h =>
  /google|bing|duckduckgo|yahoo|ecosia|baidu|yandex|qwant|startpage|brave/.test(h) ? "Suchmaschine" :
  /facebook|instagram|linkedin|twitter|^x\.com|^t\.co|pinterest|youtube|tiktok|reddit|whatsapp/.test(h) ? "Soziales Netzwerk" :
  /chatgpt|openai|perplexity|claude|gemini|copilot/.test(h) ? "KI-Assistent" : "Website";

const vor = t => { const m = Math.max(0, Math.round(t)); return m < 1 ? "gerade eben" : m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.round(m / 60)} Std.` : `vor ${Math.round(m / 1440)} Tg.`; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

let landPath = "";
async function ladeLand() {
  try {
    const t = await (await fetch("../monitor/data/welt-land.json")).json();
    const [sx, sy] = t.transform.scale, [tx, ty] = t.transform.translate;
    const arcs = t.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]); });
    const ring = ids => ids.flatMap((i, k) => { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; return k ? a.slice(1) : a; });
    const o = t.objects.land, geoms = o.geometries || [o];
    landPath = geoms.flatMap(g => g.type === "Polygon" ? [g.arcs] : g.type === "MultiPolygon" ? g.arcs : [])
      .flatMap(poly => poly.map(r => "M" + ring(r).map(([lo, la]) => X(lo).toFixed(1) + "," + Y(Math.max(la, -62)).toFixed(1)).join("L") + "Z")).join("");
  } catch { landPath = ""; }
}

function karte(laender) {
  const max = Math.max(1, ...laender.map(l => l[1]));
  const netz = [];
  for (let lo = -150; lo <= 150; lo += 30) netz.push(`M${X(lo)},0V290`);
  for (let la = -60; la <= 60; la += 30) netz.push(`M0,${Y(la)}H720`);
  const punkte = laender.filter(l => LL[l[0]]).sort((a, b) => a[1] - b[1]).map(([c, v]) => {
    const r = 2.5 + 9 * Math.sqrt(v / max);
    return `<circle cx="${X(LL[c][1]).toFixed(1)}" cy="${Y(LL[c][0]).toFixed(1)}" r="${r.toFixed(1)}"><title>${esc(land(c))}: ${fmt(v)}</title></circle>`;
  }).join("");
  return `<svg class="bz-map" viewBox="0 0 720 290" role="img" aria-label="Weltkarte der Besucher">
    ${landPath ? `<path class="bz-land" d="${landPath}"/>` : `<path class="bz-net" d="${netz.join("")}"/>`}
    <g class="bz-dots">${punkte}</g></svg>`;
}

function balken(liste, name, extra) {
  const max = Math.max(1, ...liste.map(l => l[1]));
  return liste.map(([k, v]) => `<li><span class="bz-k">${esc(name(k))}${extra ? `<small>${esc(extra(k))}</small>` : ""}</span>
    <span class="bz-bar"><i style="width:${(100 * v / max).toFixed(1)}%"></i></span><b>${fmt(v)}</b></li>`).join("");
}

function zeichne(s) {
  const jetzt = Date.now();
  const zuletzt = (s.zuletzt || []).map(z => ({ ...z, m: z.m ?? (jetzt - z.t) / 6e4 }));
  el.innerHTML = `
    ${s.demo ? `<p class="bz-demo">Vorschau mit Beispielzahlen. Echte Zahlen erscheinen, sobald der Zähler auf plansel.com eingerichtet ist.</p>` : ""}
    <div class="bz-block">
      <h3 class="bz-h"><span>1</span>Besuche im Überblick</h3>
      <dl class="bz-kpi">
        ${[["Heute", s.heute], ["Woche", s.woche], ["Monat", s.monat], ["Jahr", s.jahr], ["Gesamt", s.gesamt]].map(([k, v]) => `<div><dt>${k}</dt><dd>${fmt(v)}</dd></div>`).join("")}
      </dl>
    </div>
    <div class="bz-two">
      <div class="bz-block">
        <h3 class="bz-h"><span>2</span>Live-Zähler</h3>
        <div class="bz-live">
          <p class="bz-on"><i aria-hidden="true"></i><b>${fmt(s.online)}</b> jetzt online</p>
          <table><tbody>
            ${[["Heute", s.heute], ["Gestern", s.gestern], ["Diese Woche", s.woche], ["Diesen Monat", s.monat]].map(([k, v]) => `<tr><th>${k}</th><td>${fmt(v)}</td></tr>`).join("")}
          </tbody></table>
          <p class="bz-foot">Online: Besucher der letzten 5 Minuten${s.demo ? "" : ` · Stand ${new Date(s.stand).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`}</p>
        </div>
      </div>
      <div class="bz-block">
        <h3 class="bz-h"><span>4</span>Wer auf plansel.com verweist</h3>
        <ol class="bz-list">${balken(s.verweise || [], h => h, art)}</ol>
        ${zuletzt.length ? `<p class="bz-sub">Zuletzt</p><ul class="bz-last">${zuletzt.map(z => `<li><b>${esc(z.h)}</b><span>→ ${esc(z.p)}</span><time>${vor(z.m)}</time></li>`).join("")}</ul>` : ""}
      </div>
    </div>
    <div class="bz-block">
      <h3 class="bz-h"><span>3</span>Besucher weltweit</h3>
      <div class="bz-world">
        ${karte(s.laender || [])}
        <ol class="bz-list">${balken((s.laender || []).slice(0, 10), land)}</ol>
      </div>
    </div>
    <p class="bz-note">Gezählt wird ohne Cookies. IP-Adressen werden nicht gespeichert; ein Besucher zählt einmal pro Tag. Das Land kommt vom Server (Vercel), die verweisende Website vom Browser.</p>`;
}

async function lade() {
  if (!/(^|\.)plansel\.com$|^plansel(02|-page)?\.vercel\.app$/.test(location.hostname)) { zeichne(DEMO); return false; }
  try {
    const r = await fetch("/api/stats", { cache: "no-store" });
    if (!r.ok) throw 0;
    zeichne(await r.json());
  } catch {
    /* Auf plansel.com nie Beispielzahlen zeigen */
    if (!el.querySelector(".bz-kpi")) el.innerHTML = `<p class="bz-demo">Der Besucherzähler wird gerade eingerichtet. Die ersten Zahlen erscheinen in Kürze.</p>`;
  }
  return true;
}

if (el) {
  await ladeLand();
  if (await lade()) setInterval(lade, 30000);
}
