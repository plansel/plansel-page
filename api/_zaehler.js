/* Besucherzähler, gemeinsamer Teil für /api/hit und /api/stats.
   Speicher: Upstash Redis (in Vercel unter Storage verbinden). Keine Cookies, keine IP-Adressen gespeichert:
   Besucher werden nur über einen Tagesschlüssel (Hash aus IP, Browser und Datum) erkannt, der nach zwei Tagen verfällt. */
const crypto = require("crypto");

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const SALT = process.env.ZAEHLER_SALT || TOKEN || "plansel";
const ONLINE_MS = 5 * 60 * 1000;

const ready = () => Boolean(URL_ && TOKEN);

async function pipe(cmds) {
  const r = await fetch(URL_ + "/pipeline", {
    method: "POST",
    headers: { Authorization: "Bearer " + TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error("redis " + r.status);
  return (await r.json()).map(x => x.result);
}

/* Zeiträume nach portugiesischer Zeit: Tag, ISO-Woche, Monat, Jahr */
function periods(date = new Date()) {
  const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  const [y, m, dd] = d.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, dd));
  t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7) + 3);
  const wy = t.getUTCFullYear(), first = new Date(Date.UTC(wy, 0, 4));
  const w = 1 + Math.round(((t - first) / 864e5 - 3 + ((first.getUTCDay() + 6) % 7)) / 7);
  return { d, w: wy + "-W" + String(w).padStart(2, "0"), m: d.slice(0, 7), y: String(y) };
}

function visitorKey(req, day) {
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  const ua = String(req.headers["user-agent"] || "");
  return crypto.createHash("sha256").update(SALT + "|" + day + "|" + ip + "|" + ua).digest("hex").slice(0, 16);
}

const isBot = ua => !ua || /bot|crawl|spider|slurp|preview|monitor|headless|lighthouse|curl|wget|python|java\/|httpclient|facebookexternalhit|whatsapp|telegram/i.test(ua);

module.exports = { pipe, periods, visitorKey, isBot, ready, ONLINE_MS };
