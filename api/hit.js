/* POST /api/hit – zählt einen Seitenaufruf. Aufgerufen von zaehler.js auf jeder Seite. */
const { pipe, periods, visitorKey, isBot, ready, ONLINE_MS } = require("./_zaehler");

const HOST = /^[a-z0-9.-]{1,100}$/;

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.statusCode = 405; return res.end(); }
  if (!ready() || isBot(req.headers["user-agent"])) { res.statusCode = 204; return res.end(); }

  let body = req.body || {};
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const ref = typeof body.r === "string" && HOST.test(body.r) && !/(^|\.)plansel\.com$|^plansel(02|-page)?\.vercel\.app$/.test(body.r) ? body.r.replace(/^www\./, "") : "";
  const page = typeof body.p === "string" ? body.p.slice(0, 120) : "/";
  const cc = String(req.headers["x-vercel-ip-country"] || "").toUpperCase();
  const now = Date.now(), p = periods(), who = visitorKey(req, p.d);

  try {
    const [isNew] = await pipe([
      ["SADD", "bz:u:" + p.d, who],
      ["EXPIRE", "bz:u:" + p.d, 172800],
      ["ZADD", "bz:online", now, who],
      ["ZREMRANGEBYSCORE", "bz:online", "-inf", now - ONLINE_MS],
      ["INCR", "bz:pv"],
    ]);
    const cmds = [];
    if (isNew === 1) {
      cmds.push(["INCR", "bz:total"], ["INCR", "bz:d:" + p.d], ["INCR", "bz:w:" + p.w], ["INCR", "bz:m:" + p.m], ["INCR", "bz:y:" + p.y],
        ["EXPIRE", "bz:d:" + p.d, 3456000], ["EXPIRE", "bz:w:" + p.w, 3456000]);
      if (/^[A-Z]{2}$/.test(cc)) cmds.push(["ZINCRBY", "bz:c", 1, cc]);
    }
    if (ref) {
      cmds.push(["ZINCRBY", "bz:r", 1, ref], ["LPUSH", "bz:rl", JSON.stringify({ h: ref, p: page, t: now })], ["LTRIM", "bz:rl", 0, 29]);
    }
    if (cmds.length) await pipe(cmds);
  } catch (e) { /* Zähler darf die Seite nie stören */ }
  res.statusCode = 204; res.end();
};
