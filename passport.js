/*! ORÆGN 📟 passport.js 0.3.0 · one pager carries every game.
 *  New in 0.3.0: it also learns games from /juegos.json (the one list of ORÆGN games), so a new door needs no edit here.
 *  MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
 *  What it does: when a game ends it stamps your passport (game, result, level, the game's PÆGR head).
 *  Each stamp holds the SHA-256 of the one before, so one changed byte breaks the chain.
 *  Where it lives: this browser only (localStorage on æl.net). No server, no account. Export is a JSON file you keep.
 *  What it is not: a signature. Integrity, not identity. Evidence ≠ Authority.
 */
(function (root) {
  "use strict";
  const KEY = "oraegn.passport.v1", GENESIS = "ORÆGN · 📟 PASSPORT · GENESIS · HUMAN://ROOT";
  const GAMES = [
    { id: "flight", emoji: "🛩️", name: "ORÆGN", es: "El vuelo por la red æ", en: "The flight through the æ network", url: "https://xn--l-3fa.net/", level: false },
    { id: "zacapa", emoji: "🛸", name: "Zacapa", es: "De Atitlán a Zacapa", en: "Atitlán to Zacapa", url: "https://xn--l-3fa.net/zacapa/", level: false },
    { id: "raece", emoji: "🏎️", name: "RÆCE", es: "Carretera 83 de noche", en: "Highway 83 at night", url: "https://xn--l-3fa.net/raece/", level: true },
    { id: "izabal", emoji: "🚤", name: "IZABAL", es: "De El Estor a Livingston", en: "El Estor to Livingston", url: "https://xn--l-3fa.net/izabal/", level: true },
    { id: "motagua", emoji: "⏳", name: "MOTAGUA", es: "El río del tiempo: jade y perezosos gigantes", en: "The river of time: jade and giant sloths", url: "https://xn--l-3fa.net/motagua/", level: true },
    { id: "duo", emoji: "🛸🛸", name: "DÚO", es: "wætz y Asimov: inglés, computación y braille de agentes", en: "wætz and Asimov: English, computing and agent braille", url: "https://xn--l-3fa.net/duo/", level: true },
  ];
  // learn the rest from /juegos.json (built-in list stays as the fallback when offline or in node)
  let loading = null;
  function load() { if (loading) return loading; if (typeof fetch !== "function") return (loading = Promise.resolve(GAMES));
    loading = fetch("/juegos.json", { cache: "no-store" }).then((r) => r.json()).then((j) => { for (const g of (j && j.juegos) || [])
      if (g && /^[a-z0-9-]+$/.test(g.id || "") && !GAMES.some((x) => x.id === g.id)) GAMES.push({ id: g.id, emoji: g.emoji || "🎮", name: g.name || g.id, es: g.es || "", en: g.en || "", url: g.url || "", level: !!g.level });
      return GAMES; }).catch(() => GAMES); return loading; }
  const mem = {};
  const store = (() => { try { const s = root.localStorage; s.setItem("oraegn.t", "1"); s.removeItem("oraegn.t"); return s; } catch (e) {
    return { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } }; } })();

  const canon = (o) => JSON.stringify(o, Object.keys(o).sort());
  async function sha(s) {
    if (root.crypto && root.crypto.subtle) { const b = await root.crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
      return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); }
    return require("crypto").createHash("sha256").update(s).digest("hex");
  }
  const core = (st) => { const c = Object.assign({}, st); delete c.hash; return c; };
  function read() { try { const d = JSON.parse(store.getItem(KEY) || "null"); if (d && Array.isArray(d.stamps)) return d; } catch (e) {} return { v: 1, stamps: [] }; }
  const head = (d = read()) => (d.stamps.length ? "æ:///passport/head#" + d.stamps[d.stamps.length - 1].hash.slice(0, 12) : "æ:///passport/genesis");

  /** stamp(game, {result, level, receipts, head}) → Promise<stamp> · called by a game when it ends */
  async function stamp(game, data = {}) {
    if (!GAMES.some((g) => g.id === game)) await load();
    if (!GAMES.some((g) => g.id === game)) throw Error("UNKNOWN_GAME " + game);
    const d = read(), prevHash = d.stamps.length ? d.stamps[d.stamps.length - 1].hash : await sha(GENESIS);
    const st = { n: d.stamps.length + 1, game, t: data.t || new Date().toISOString(), result: data.result || {},
      level: typeof data.level === "number" ? +data.level.toFixed(2) : null, receipts: data.receipts || 0, pager: data.head || null, prev: prevHash };
    st.hash = await sha(canon(Object.assign({}, st, { result: canon(st.result) })));
    d.stamps.push(st); store.setItem(KEY, JSON.stringify(d));
    return st;
  }
  /** verify(d?) → Promise<{ok, n, broken}> · walks the whole chain from genesis */
  async function verify(d = read()) {
    let prev = await sha(GENESIS);
    for (let i = 0; i < d.stamps.length; i++) { const st = d.stamps[i];
      const h = await sha(canon(Object.assign({}, core(st), { result: canon(st.result || {}) })));
      if (st.prev !== prev || st.hash !== h || st.n !== i + 1) return { ok: false, n: d.stamps.length, broken: i + 1 };
      prev = st.hash; }
    return { ok: true, n: d.stamps.length, broken: null };
  }
  /** summary() → per game: plays, last, best, level now */
  function summary(d = read()) {
    return GAMES.map((g) => { const s = d.stamps.filter((x) => x.game === g.id), last = s[s.length - 1] || null;
      return Object.assign({}, g, { plays: s.length, last, levels: s.filter((x) => x.level != null).map((x) => x.level) }); });
  }
  function exportJSON() { const d = read(); return JSON.stringify({ passport: "ORÆGN 📟", head: head(d), genesis: GENESIS, exported: new Date().toISOString(), stamps: d.stamps }, null, 2); }
  async function importJSON(text) { const o = JSON.parse(text), d = { v: 1, stamps: o.stamps || [] }; const v = await verify(d);
    if (!v.ok) throw Error("BROKEN_CHAIN at stamp " + v.broken); store.setItem(KEY, JSON.stringify(d)); return v; }

  const api = { version: "0.3.0", KEY, GENESIS, GAMES, load, read, head, stamp, verify, summary, exportJSON, importJSON, _store: store };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.PASSPORT = api;
})(typeof window !== "undefined" ? window : globalThis);
