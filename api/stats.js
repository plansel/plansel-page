/* GET /api/stats – Zahlen für den Besucherbereich auf index4.html */
const { pipe, periods, ready, ONLINE_MS } = require("./_zaehler");

const pairs = a => { const o = []; for (let i = 0; i + 1 < (a || []).length; i += 2) o.push([a[i], Number(a[i + 1])]); return o; };

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (!ready()) { res.statusCode = 503; return res.end('{"error":"nicht eingerichtet"}'); }
  const now = Date.now(), p = periods(), yd = periods(new Date(now - 864e5));
  try {
    const r = await pipe([
      ["ZREMRANGEBYSCORE", "bz:online", "-inf", now - ONLINE_MS],
      ["ZCARD", "bz:online"],
      ["GET", "bz:d:" + p.d], ["GET", "bz:d:" + yd.d], ["GET", "bz:w:" + p.w], ["GET", "bz:m:" + p.m], ["GET", "bz:y:" + p.y], ["GET", "bz:total"],
      ["ZREVRANGE", "bz:c", 0, 39, "WITHSCORES"],
      ["ZREVRANGE", "bz:r", 0, 14, "WITHSCORES"],
      ["LRANGE", "bz:rl", 0, 7],
    ]);
    const n = v => Number(v) || 0;
    res.setHeader("Cache-Control", "public, s-maxage=15, stale-while-revalidate=60");
    res.end(JSON.stringify({
      online: n(r[1]),
      heute: n(r[2]), gestern: n(r[3]), woche: n(r[4]), monat: n(r[5]), jahr: n(r[6]), gesamt: n(r[7]),
      laender: pairs(r[8]),
      verweise: pairs(r[9]),
      zuletzt: (r[10] || []).map(s => { try { return JSON.parse(s); } catch { return null; } }).filter(Boolean),
      stand: now,
    }));
  } catch (e) {
    res.statusCode = 502; res.end('{"error":"speicher"}');
  }
};
