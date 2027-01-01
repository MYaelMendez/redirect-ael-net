/*! DÚO🛸 · game.js · the rules, with no drawing and no clock.
 *  MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
 *  GÆMR door 6 · .game format oraegn.game/0 (see game.json). PÆGR signs, the passport stamps; this file decides.
 *  Two saucers linked by .llm fly across Guatemala (Antigua → Atitlán → Zacapa → Quiriguá → Livingston).
 *   · wætz pilots YOUR saucer: the human learns English and computing.
 *   · Asimov pilots the AGENT saucer: the agent speaks braille. Its braille is æscii layer 1:
 *     every UTF-8 byte b is shown as the cell U+2800 + b, so agents write bytes people can see.
 *  At each lesson the pager shows a Spanish computing word; two English gates open. Fly into the right one,
 *  slow, and hold v| 1.2 s to sign it. The rules (not the model, not the agent) decide if it is right.
 *  Places are real; distances are art, not a map.
 *
 *  RULES IN PLAIN SIGHT
 *  1. Adaptive (same open rule as the other doors): level += (right rate of last 10 − 0.80) × 0.25, kept in 0.5–2.0.
 *     Level raises the speed and shortens the gate.
 *  2. Authority: an answer counts only when you sign it with v| (hold 1.2 s, under 30% speed) → æ2 receipt.
 *  3. Truth: signing the wrong gate is a miss. The agent may say anything; only the word list decides.
 *  4. Link: keep within reach of Asimov (the .llm link, 900 units). Drifting out counts a broken link.
 */
(function (root) {
  "use strict";
  const VMAX = 900, HOLD = 1.2, LANE = 330, REACH = 180, LINK = 900, GAP = 6200, ZONE = 1700;
  const TARGET = 0.8, GAIN = 0.25, WIN = 10, HALF = 760;
  const PLACES = [
    { id: "antigua", name: "Antigua Guatemala", es: "el arco y el Volcán de Agua", en: "the arch and Volcán de Agua" },
    { id: "atitlan", name: "Lago de Atitlán", es: "tres volcanes sobre el lago", en: "three volcanoes over the lake" },
    { id: "zacapa", name: "Zacapa", es: "el valle del Motagua", en: "the Motagua valley" },
    { id: "quirigua", name: "Quiriguá", es: "las estelas mayas", en: "the Maya stelae" },
    { id: "livingston", name: "Livingston", es: "el Caribe", en: "the Caribbean" },
  ];
  // Spanish computing word → English word, and a look-alike that is wrong
  const WORDS = [
    { es: "bucle", en: "loop", no: "look" }, { es: "archivo", en: "file", no: "fill" },
    { es: "nube", en: "cloud", no: "clown" }, { es: "llave", en: "key", no: "kid" },
    { es: "ratón", en: "mouse", no: "moose" }, { es: "pantalla", en: "screen", no: "scream" },
    { es: "código", en: "code", no: "coat" }, { es: "correo", en: "mail", no: "meal" },
    { es: "teclado", en: "keyboard", no: "keyhole" }, { es: "red", en: "network", no: "homework" },
  ];
  const L = GAP * (WORDS.length + 1);

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /** utf8("ratón") → [114,97,116,195,179,110] · no TextEncoder needed */
  const utf8 = (s) => Array.from(unescape(encodeURIComponent(String(s).normalize("NFC"))), (c) => c.charCodeAt(0));
  /** agent braille (æscii layer 1): byte b → U+2800 + b */
  const agentBraille = (s) => utf8(s).map((b) => String.fromCharCode(0x2800 + b)).join("");
  const fromAgentBraille = (t) => decodeURIComponent(escape(Array.from(t, (c) => String.fromCharCode(c.charCodeAt(0) - 0x2800)).join("")));
  const placeOf = (i) => PLACES[Math.min(PLACES.length - 1, Math.floor(i / 2))];
  const agentX = (y) => 380 * Math.sin(y / 3100) + 160 * Math.sin(y / 1370 + 1.1);

  function createGame(opts = {}) {
    const o = Object.assign({ seed: 2027, tease: null }, opts), r = rng(o.seed);
    const gates = WORDS.map((w, i) => ({ i, y: GAP * (i + 1), word: w, right: r() < 0.5 ? -1 : 1, place: placeOf(i).id, done: false, signed: null, braille: agentBraille(w.en) }));
    const s = { t: 0, frames: 0, y: 0, x: 0, vx: 0, speed: 0, level: 1, done: false, outcomes: [], right: 0, wrong: 0, missed: 0, broken: 0,
      linkOut: false, hold: 0, at: null, place: null, gates, length: L };
    const rate = () => (s.outcomes.length ? s.outcomes.filter(Boolean).length / s.outcomes.length : TARGET);
    function outcome(ok, ev, why, extra = {}) {
      s.outcomes.push(ok); if (s.outcomes.length > WIN) s.outcomes.shift();
      if (o.tease !== "noadapt" && s.outcomes.length >= 3) s.level = Math.max(0.5, Math.min(2, s.level + (rate() - TARGET) * GAIN));
      ev.push(Object.assign({ type: why, level: s.level, rate: rate() }, extra));
    }
    const zoneLen = () => ZONE / Math.sqrt(s.level);
    /** step(dt, {steer:-1..1, hold}) → events[] */
    function step(dt, input = {}) {
      const ev = []; if (s.done) return ev; s.frames++; s.t += dt;
      const steer = Math.max(-1, Math.min(1, input.steer || 0)), hold = !!input.hold;
      const vtop = VMAX * (0.7 + 0.3 * s.level);
      if (hold) s.speed = Math.max(0, s.speed - VMAX * 1.4 * dt); else s.speed = Math.min(vtop, s.speed + VMAX * 0.5 * dt);
      s.vx += (steer * 1000 - s.vx * 2.4) * dt; s.x = Math.max(-HALF, Math.min(HALF, s.x + s.vx * dt)); s.y += (s.speed + 70) * dt;
      // places
      const gi = gates.findIndex((g) => !g.done); const pl = placeOf(gi < 0 ? WORDS.length - 1 : gi).id;
      if (pl !== s.place) { s.place = pl; ev.push({ type: "place", id: pl }); }
      // the .llm link to Asimov (not checked inside a gate: you may leave formation to answer)
      const g = gates.find((q) => !q.done && s.y > q.y - zoneLen() && s.y < q.y);
      const out = !g && Math.abs(s.x - agentX(s.y)) > LINK && o.tease !== "nolink";
      if (out && !s.linkOut) { s.linkOut = true; s.broken++; outcome(false, ev, "link"); } if (!out) s.linkOut = false;
      // gates
      if (g && s.at !== g.i) { s.at = g.i; s.hold = 0; ev.push({ type: "gate", i: g.i, es: g.word.es, braille: g.braille }); }
      if (g) { const lane = Math.abs(s.x - LANE) < REACH ? 1 : Math.abs(s.x + LANE) < REACH ? -1 : 0;
        if (lane && ((hold && s.speed < VMAX * 0.3) || o.tease === "nohold")) { if (s._lane !== lane) { s.hold = 0; s._lane = lane; }
          s.hold += dt; ev.push({ type: "sign", i: g.i, p: Math.min(1, s.hold / HOLD), lane }); }
        if (lane && (s.hold >= HOLD || o.tease === "nohold")) { g.done = true; g.signed = lane; s.at = null; s.hold = 0; s._lane = 0;
          const ok = lane === g.right || o.tease === "anyanswer", word = lane === g.right ? g.word.en : g.word.no;
          ok ? s.right++ : s.wrong++;
          outcome(ok, ev, ok ? "right" : "wrong", { i: g.i, es: g.word.es, en: g.word.en, said: word, tier: "æ2", braille: agentBraille(word), place: g.place }); } }
      const missed = gates.find((q) => !q.done && s.y >= q.y);
      if (missed) { missed.done = true; s.missed++; s.at = null; s.hold = 0; outcome(false, ev, "missed", { i: missed.i, es: missed.word.es, en: missed.word.en }); }
      if (s.y >= L) { s.y = L; s.done = true;
        ev.push({ type: "arrive", t: +s.t.toFixed(2), right: s.right, wrong: s.wrong, missed: s.missed, broken: s.broken, level: s.level, of: WORDS.length }); }
      return ev;
    }
    const snapshot = () => ({ frames: s.frames, y: +s.y.toFixed(2), x: +s.x.toFixed(3), level: +s.level.toFixed(4), right: s.right, wrong: s.wrong, missed: s.missed, broken: s.broken });
    return { state: s, step, snapshot, rate, opts: o, zoneLen };
  }

  /** autopilot({know, holds}) · know = chance it picks the right gate; used by tests and films */
  function autopilot(g, { know = 1, holds = true, loose = false } = {}) {
    const s = g.state, q = s.gates.find((x) => !x.done && s.y > x.y - g.zoneLen() - 1400);
    let tx = loose ? (s.frames % 900 < 450 ? 740 : -740) : agentX(s.y + 300), hold = false;
    if (q) { const pick = know >= 1 || ((q.i * 7919 + 13) % 100) / 100 < know ? q.right : -q.right; tx = pick * LANE;
      if (holds && s.y > q.y - g.zoneLen() && Math.abs(s.x - tx) < REACH - 40) hold = true; }
    const d = tx - s.x - s.vx * 0.3;
    return { steer: Math.abs(d) < 10 ? 0 : Math.sign(d) * Math.min(1, Math.abs(d) / 150), hold };
  }

  const api = { createGame, autopilot, PLACES, WORDS, L, GAP, LANE, LINK, HOLD, VMAX, TARGET, GAIN, WIN, HALF, agentX, utf8, agentBraille, fromAgentBraille, version: "0.1.0" };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.DUO = api;
})(typeof window !== "undefined" ? window : globalThis);
