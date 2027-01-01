/*! MOTAGUA⏳ · game.js · the rules, with no drawing and no clock.
 *  MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
 *  GÆMR door 5 · .game format oraegn.game/0 (see game.json). PÆGR signs, the passport stamps, voices talk; this file decides.
 *  The Zacapa saucer 🛸 is a time machine over the Motagua fault.
 *   Era 1 · Cretaceous, ~95 million years ago: under the Sierra de las Minas two plates grind; hot fluid runs up
 *           cracks in serpentinite. Hover over a glowing vein and hold v| → it crystallizes as jade.
 *   Time jump: the fault moves, the jade rises, a river cuts the valley.
 *   Era 2 · late Pleistocene: fly low down the Motagua past waterfalls to Estanzuela, where giant ground sloths
 *           (Eremotherium), gomphotheres (Cuvieronius) and glyptodonts lived. Land at Estanzuela with v|.
 *  Science notes (sources in README): north-of-fault jadeitite zircon ages ~98–80 Ma; Estanzuela is Guatemala's richest
 *  late-Pleistocene mammal site; no dinosaur fossils are reported from Guatemala, so dinosaurs are shown as "of the era".
 *  Dinosaurs and giant sloths never met: ~95 million years apart. Places are real; distances are art, not a map.
 *
 *  RULES IN PLAIN SIGHT
 *  1. Adaptive (same open rule as RÆCE and IZABAL): level += (clean rate of last 10 − 0.80) × 0.25, kept in 0.5–2.0.
 *     Level raises the flow, the drift and how many rocks and logs share the way.
 *  2. Care: near the animals (3 zones in Era 2) above 40% speed counts as a violation. v| slows you.
 *  3. Authority: a jade vein or the landing needs you slow, right over it, holding v| 1.2 s → æ2 receipt.
 *  4. Four coordinates x·y·z·æ. æ is time: years before today (0 = today). Era 1 runs −98 → −92 million years
 *     (inside the ~98–80 Ma jadeitite ages north of the fault), the jump falls to −30,000, Era 2 runs −30,000 → −12,000
 *     (late Pleistocene), the museum is æ 0. z is depth/height in km: ~−25 km where jade forms (5–11 kbar), low flight over the river.
 */
(function (root) {
  "use strict";
  const L = 64000, VMAX = 900, HOLD = 1.2, STOPZ = 1500, CARE_MAX = 0.4, REACH = 200;
  const TARGET = 0.8, GAIN = 0.25, WIN = 10;
  const JUMP = { from: 0.42, to: 0.48 };           // the time jump: nothing to hit, nothing scored
  const STOPS = [
    { id: "origen", name: "Sierra de las Minas", f: 0, start: true, era: 1, es: "Hace ~95 millones de años", en: "~95 million years ago" },
    { id: "veta1", name: "Veta de jade I", f: 0.11, era: 1, off: 0.28, es: "Fluido caliente en la serpentinita", en: "Hot fluid in serpentinite" },
    { id: "veta2", name: "Veta de jade II", f: 0.23, era: 1, off: -0.3, es: "Presión alta, temperatura baja", en: "High pressure, low temperature" },
    { id: "veta3", name: "Veta de jade III", f: 0.35, era: 1, off: 0.22, es: "Jadeíta casi pura", en: "Nearly pure jadeite" },
    { id: "estanzuela", name: "Estanzuela", f: 0.9, era: 2, off: 0, es: "Donde aparecieron sus huesos", en: "Where their bones were found" },
    { id: "museo", name: "Museo de Estanzuela · hoy", f: 0.985, end: true, era: 3, es: "Hoy, en el museo", en: "Today, in the museum" },
  ];
  const ANIMALS = [
    { id: "perezoso", name: "Eremotherium", es: "perezoso gigante", en: "giant ground sloth", from: 0.55, to: 0.61 },
    { id: "mastodonte", name: "Cuvieronius", es: "mastodonte", en: "gomphothere", from: 0.67, to: 0.73 },
    { id: "gliptodonte", name: "Glyptotherium", es: "gliptodonte", en: "glyptodont", from: 0.79, to: 0.84 },
  ];
  // path shape by fraction of L: [f, width, winding]. Era 1 = a crack in the rock, Era 2 = the river valley.
  const SHAPE = [[0, 1300, 500], [0.1, 900, 650], [0.2, 760, 700], [0.34, 900, 600], [0.42, 1500, 200], [0.48, 1700, 300], [0.55, 1200, 650], [0.7, 1000, 700], [0.88, 1300, 500], [1, 1800, 200]];

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function lerpShape(f, k) { for (let i = 1; i < SHAPE.length; i++) if (f <= SHAPE[i][0]) { const a = SHAPE[i - 1], b = SHAPE[i], u = (f - a[0]) / (b[0] - a[0]), e = u * u * (3 - 2 * u); return a[k] + (b[k] - a[k]) * e; } return SHAPE[SHAPE.length - 1][k]; }
  const F = (y) => Math.max(0, Math.min(1, y / L));
  const width = (y) => lerpShape(F(y), 1);
  const center = (y) => { const amp = lerpShape(F(y), 2); return amp * (0.6 * Math.sin(y / 2900) + 0.4 * Math.sin(y / 1290 + 0.7)); };
  const eraOf = (y) => (F(y) < JUMP.from ? 1 : F(y) < JUMP.to ? 0 : 2);        // 0 = jumping through time
  const animalAt = (y) => ANIMALS.find((a) => F(y) > a.from && F(y) < a.to) || null;
  /** æ(y) · the time coordinate, years before today; it only ever moves toward 0 */
  function ae(y) { const f = F(y);
    if (f < JUMP.from) return Math.round(-98e6 + 6e6 * (f / JUMP.from));
    if (f < JUMP.to) { const u = (f - JUMP.from) / (JUMP.to - JUMP.from); return -Math.round(92e6 * Math.pow(30e3 / 92e6, u)); }
    const sf = (d) => d.f * (L - 800) / L, end = sf(STOPS[STOPS.length - 2]); if (f < end) return -Math.round(30000 - 18000 * (f - JUMP.to) / (end - JUMP.to));
    return f >= sf(STOPS[STOPS.length - 1]) - 0.0005 ? 0 : -12000; }
  const zkm = (y) => (eraOf(y) === 1 ? -25 : eraOf(y) === 0 ? 0 : 0.03);
  const targetX = (d) => center(d.y + STOPZ * 0.5) + (d.off || 0) * width(d.y + STOPZ * 0.5) / 2;

  function createGame(opts = {}) {
    const o = Object.assign({ seed: 1974, tease: null }, opts), r = rng(o.seed);
    const stops = STOPS.map((d) => Object.assign({}, d, { y: Math.round(d.f * (L - 800)), done: !!d.start }));
    const s = { t: 0, frames: 0, y: 0, x: 0, vx: 0, speed: 0, level: 1, done: false, obs: [], next: 2500, outcomes: [], met: 0, clean: 0, bumps: 0,
      care: 0, speeding: false, hold: 0, at: null, jade: 0, landed: false, era: 1, stops, length: L };
    const rate = () => (s.outcomes.length ? s.outcomes.filter(Boolean).length / s.outcomes.length : TARGET);
    function outcome(ok, ev, why) {
      s.outcomes.push(ok); if (s.outcomes.length > WIN) s.outcomes.shift(); s.met++; ok ? s.clean++ : 0;
      if (o.tease !== "noadapt" && s.outcomes.length >= 3) s.level = Math.max(0.5, Math.min(2, s.level + (rate() - TARGET) * GAIN));
      ev.push({ type: ok ? "pass" : why, level: s.level, rate: rate() });
    }
    /** step(dt, {steer:-1..1, hold}) → events[] · v| slows the saucer; over a vein it makes jade; at Estanzuela it lands */
    function step(dt, input = {}) {
      const ev = []; if (s.done) return ev; s.frames++; s.t += dt;
      const steer = Math.max(-1, Math.min(1, input.steer || 0)), hold = !!input.hold;
      if (hold) s.speed = Math.max(0, s.speed - VMAX * 1.3 * dt); else s.speed = Math.min(VMAX, s.speed + VMAX * 0.45 * dt);
      const era = eraOf(s.y);
      if (era !== s.era) { s.era = era; ev.push({ type: "era", era }); }
      const flow = era === 0 ? 900 : 60 + 40 * s.level;                                   // the jump carries you through time
      const drift = era === 1 ? Math.sin(s.t * 0.9 + o.seed) * Math.sin(s.t * 0.31) * 130 * s.level : 0;   // the fault shudders
      s.vx += (steer * 900 - s.vx * 2.2 + drift) * dt;
      s.x += s.vx * dt; s.y += (s.speed + flow * (s.speed > 30 || era === 0 ? 1 : 0.5)) * dt;
      // walls of the crack / banks of the river
      const c = center(s.y), half = width(s.y) / 2 - 60;
      if (Math.abs(s.x - c) > half) { s.x = c + Math.sign(s.x - c) * half; s.vx *= -0.3;
        if (!s._wall && era !== 0) { s._wall = true; s.bumps++; s.speed *= 0.45; outcome(false, ev, "wall"); } } else s._wall = false;
      // care rule: the animals
      const an = o.tease === "nocare" ? null : animalAt(s.y), fast = !!an && s.speed > VMAX * CARE_MAX;
      if (an && s._animal !== an.id) { s._animal = an.id; ev.push({ type: "animal", id: an.id, in: true }); }
      if (!an && s._animal) { ev.push({ type: "animal", id: s._animal, in: false }); s._animal = null; }
      if (fast && !s.speeding) { s.speeding = true; s.care++; outcome(false, ev, "care"); } if (!fast) s.speeding = false;
      // stops: slow, right over the target, hold v|
      const dk = stops.find((d) => !d.done && !d.end && s.y > d.y && s.y < d.y + STOPZ);
      if (dk && s.at !== dk.id) { s.at = dk.id; s.hold = 0; ev.push({ type: "stopzone", id: dk.id, era: dk.era }); }
      if (!dk && s.at) { ev.push({ type: "stopmissed", id: s.at, p: s.hold / HOLD }); s.at = null; s.hold = 0; }
      if (dk && Math.abs(s.x - targetX(dk)) < REACH) {
        if ((hold && s.speed < VMAX * 0.3) || o.tease === "nohold") { s.hold += dt; ev.push({ type: "sign", id: dk.id, p: Math.min(1, s.hold / HOLD) }); }
        if (s.hold >= HOLD || o.tease === "nohold") { dk.done = true; s.at = null; s.hold = 0;
          if (dk.era === 1) { s.jade++; ev.push({ type: "jade", id: dk.id, name: dk.name, n: s.jade, tier: "æ2", ae: ae(s.y), z: zkm(s.y) }); }
          else { s.landed = true; ev.push({ type: "landed", id: dk.id, name: dk.name, tier: "æ2", ae: ae(s.y), z: zkm(s.y) }); } }
      }
      // rocks in the crack, logs and rocks in the river; more with level; none near animals, stops or the jump
      if (s.y + 5000 > s.next) { const yy = s.next + 5000, e2 = eraOf(yy);
        if (e2 !== 0 && !animalAt(yy) && !stops.some((d) => yy > d.y - 400 && yy < d.y + STOPZ + 200)) { const w = width(yy) * 0.75;
          s.obs.push({ y: yy, x: center(yy) + (r() * 2 - 1) * w / 2, kind: e2 === 1 ? "roca" : r() < 0.6 ? "tronco" : "roca", vx: e2 === 2 ? (r() * 2 - 1) * 30 : 0, met: false }); }
        s.next += (1200 + r() * 1100) / s.level; }
      for (const b of s.obs) { b.x += b.vx * dt; const bc = center(b.y), bh = width(b.y) / 2 - 80; if (Math.abs(b.x - bc) > bh) b.vx *= -1;
        const reach = b.kind === "tronco" ? 110 : 85;
        if (!b.met && Math.abs(b.y - s.y) < 70 && Math.abs(b.x - s.x) < reach) { b.met = true; s.speed *= 0.35; outcome(false, ev, "hit"); }
        else if (!b.met && b.y < s.y - 90) { b.met = true; outcome(true, ev); } }
      s.obs = s.obs.filter((b) => b.y > s.y - 1500);
      const end = stops[stops.length - 1];
      if (s.y >= end.y) { s.y = end.y; s.done = true;
        ev.push({ type: "arrive", t: +s.t.toFixed(2), met: s.met, clean: s.clean, jade: s.jade, landed: s.landed, care: s.care, level: s.level, ae: 0 }); }
      return ev;
    }
    const snapshot = () => ({ frames: s.frames, y: +s.y.toFixed(2), x: +s.x.toFixed(3), level: +s.level.toFixed(4), met: s.met, clean: s.clean, jade: s.jade, landed: s.landed, care: s.care });
    return { state: s, step, snapshot, rate, opts: o };
  }

  /** autopilot({skill, care, holds}) · used by tests and films */
  function autopilot(g, { skill = 1, care = true, holds = true } = {}) {
    const s = g.state, c = center(s.y + 380), w = width(s.y + 380), half = w / 2 - 60;
    const dk = s.stops.find((d) => !d.done && !d.end && s.y > d.y - 1500 && s.y < d.y + STOPZ);
    let tx;
    if (dk && holds) tx = targetX(dk);
    else {
      const lanes = [-1, 0, 1].map((k) => c + k * Math.min(half - 70, 330)), look = 700 + 2200 * skill;
      let best = lanes[1], gap = -1;
      for (const lx of lanes) { const near = s.obs.filter((b) => !b.met && b.y > s.y && b.y - s.y < look && Math.abs(b.x - lx) < 140);
        const gp = near.length ? Math.min(...near.map((b) => b.y - s.y)) : look * 2; if (gp > gap + 1) { gap = gp; best = lx; } }
      tx = skill < 0.5 ? lanes[Math.floor(s.frames / 110) % 3] : best;
    }
    const d = tx - s.x - s.vx * 0.35;
    let hold = false;
    if (dk && holds && s.y > dk.y) hold = Math.abs(s.x - targetX(dk)) < REACH - 40;
    if (care && (animalAt(s.y) || animalAt(s.y + 900)) && s.speed > VMAX * (CARE_MAX - 0.06)) hold = true;
    return { steer: Math.abs(d) < 12 ? 0 : Math.sign(d) * Math.min(1, Math.abs(d) / 160), hold };
  }

  const api = { createGame, autopilot, STOPS, ANIMALS, JUMP, L, VMAX, HOLD, CARE_MAX, TARGET, GAIN, WIN, width, center, eraOf, animalAt, targetX, ae, zkm, version: "0.2.0" };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.MOTAGUA = api;
})(typeof window !== "undefined" ? window : globalThis);
