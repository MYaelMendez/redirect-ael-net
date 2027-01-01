/*! IZABAL🚤 · game.js · the rules, with no drawing and no clock.
 *  MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
 *  ORÆGN stage 4 · .game format oraegn.game/0 (see game.json). PÆGR signs, the passport stamps, voices talk; this file decides.
 *  A lancha from El Estor across Lago de Izabal, past the Castillo de San Felipe, down Río Dulce
 *  through El Golfete and the canyon to Livingston on the Caribbean. Places are real; distances are art, not a chart.
 *
 *  RULES IN PLAIN SIGHT
 *  1. Adaptive (same open rule as RÆCE): level += (clean rate of last 10 − 0.80) × 0.25, kept in 0.5–2.0.
 *     Level raises wind, current drift and how many logs and cayucos share the water.
 *  2. Care: El Golfete has a manatee zone. Inside it, above 40% speed counts as a violation. v| slows you.
 *  3. Authority: to moor at a dock you slow down, keep to the right bank and hold v| 1.2 s → æ2 receipt.
 */
(function (root) {
  "use strict";
  const L = 60000, VMAX = 900, HOLD = 1.2, DOCKZ = 1600, MANATEE_MAX = 0.4;
  const TARGET = 0.8, GAIN = 0.25, WIN = 10;
  const DOCKS = [
    { id: "estor", name: "El Estor", f: 0, start: true, es: "Pescadores del lago", en: "Lake fishers" },
    { id: "sanfelipe", name: "Castillo de San Felipe", f: 0.22, es: "Fortaleza de 1652 en la boca del río", en: "A 1652 fort at the river mouth" },
    { id: "riodulce", name: "Río Dulce", f: 0.33, es: "El puente y el pueblo", en: "The bridge and the town" },
    { id: "golfete", name: "El Golfete", f: 0.5, es: "Biotopo Chocón Machacas", en: "Chocón Machacas reserve" },
    { id: "livingston", name: "Livingston", f: 0.97, end: true, es: "Casa garífuna frente al Caribe", en: "Garífuna home on the Caribbean" },
  ];
  const ZONE = { from: 0.41, to: 0.53 };          // manatees
  // river shape by fraction of L: width and how much the channel winds
  const SHAPE = [[0, 3000, 900], [0.14, 2600, 900], [0.2, 900, 300], [0.3, 800, 250], [0.36, 1900, 500], [0.55, 1700, 500], [0.6, 560, 380], [0.9, 540, 420], [1, 1400, 200]];

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function lerpShape(f, k) { for (let i = 1; i < SHAPE.length; i++) if (f <= SHAPE[i][0]) { const a = SHAPE[i - 1], b = SHAPE[i], u = (f - a[0]) / (b[0] - a[0]), e = u * u * (3 - 2 * u); return a[k] + (b[k] - a[k]) * e; } return SHAPE[SHAPE.length - 1][k]; }
  const width = (y) => lerpShape(Math.max(0, Math.min(1, y / L)), 1);
  const center = (y) => { const amp = lerpShape(Math.max(0, Math.min(1, y / L)), 2); return amp * (0.6 * Math.sin(y / 3100) + 0.4 * Math.sin(y / 1370 + 1.3)); };
  const inZone = (y) => y / L > ZONE.from && y / L < ZONE.to;
  const open = (y) => width(y) > 1500;            // lake and Golfete: wind has room

  function createGame(opts = {}) {
    const o = Object.assign({ seed: 1652, tease: null }, opts), r = rng(o.seed);
    const docks = DOCKS.map((d) => Object.assign({}, d, { y: Math.round(d.f * (L - 800)), moored: !!d.start }));
    const s = { t: 0, frames: 0, y: 0, x: 0, vx: 0, speed: 0, level: 1, done: false, obs: [], next: 2500, outcomes: [], met: 0, clean: 0, bumps: 0,
      manatee: 0, speeding: false, hold: 0, atDock: null, moored: 0, passengers: 0, docks, length: L };
    const rate = () => (s.outcomes.length ? s.outcomes.filter(Boolean).length / s.outcomes.length : TARGET);
    function outcome(ok, ev, why) {
      s.outcomes.push(ok); if (s.outcomes.length > WIN) s.outcomes.shift(); s.met++; ok ? s.clean++ : 0;
      if (o.tease !== "noadapt" && s.outcomes.length >= 3) s.level = Math.max(0.5, Math.min(2, s.level + (rate() - TARGET) * GAIN));
      ev.push({ type: ok ? "pass" : why, level: s.level, rate: rate() });
    }
    /** step(dt, {steer:-1..1, hold}) → events[] · v| slows the boat; at a dock it moors */
    function step(dt, input = {}) {
      const ev = []; if (s.done) return ev; s.frames++; s.t += dt;
      const steer = Math.max(-1, Math.min(1, input.steer || 0)), hold = !!input.hold;
      if (hold) s.speed = Math.max(0, s.speed - VMAX * 1.3 * dt); else s.speed = Math.min(VMAX, s.speed + VMAX * 0.45 * dt);
      const current = 60 + 40 * s.level * (open(s.y) ? 0.4 : 1);                        // the river carries you to the sea
      const wind = open(s.y) ? Math.sin(s.t * 0.7 + o.seed) * Math.sin(s.t * 0.23) * 140 * s.level : 0;
      s.vx += (steer * 900 - s.vx * 2.2 + wind) * dt;
      s.x += s.vx * dt; s.y += (s.speed + current * (s.speed > 30 ? 1 : 0.5)) * dt;
      // banks
      const c = center(s.y), half = width(s.y) / 2 - 60;
      if (Math.abs(s.x - c) > half) { s.x = c + Math.sign(s.x - c) * half; s.vx *= -0.3;
        if (!s._onBank) { s._onBank = true; s.bumps++; s.speed *= 0.45; outcome(false, ev, "bank"); } } else s._onBank = false;
      // care rule: manatees
      const z = inZone(s.y) && o.tease !== "nomanatee", fast = z && s.speed > VMAX * MANATEE_MAX;
      if (z && !s._zone) { s._zone = true; ev.push({ type: "zone", in: true }); } if (!inZone(s.y) && s._zone) { s._zone = false; ev.push({ type: "zone", in: false }); }
      if (fast && !s.speeding) { s.speeding = true; s.manatee++; outcome(false, ev, "manatee"); } if (!fast) s.speeding = false;
      // docks: slow, right bank, hold v|
      const dk = docks.find((d) => !d.moored && !d.end && s.y > d.y && s.y < d.y + DOCKZ);
      if (dk && s.atDock !== dk.id) { s.atDock = dk.id; s.hold = 0; ev.push({ type: "dockzone", id: dk.id }); }
      if (!dk && s.atDock) { ev.push({ type: "dockmissed", id: s.atDock, p: s.hold / HOLD }); s.atDock = null; s.hold = 0; }
      if (dk && s.x > c + half - 320) {
        if ((hold && s.speed < VMAX * 0.3) || o.tease === "nohold") { s.hold += dt; ev.push({ type: "sign", id: dk.id, p: Math.min(1, s.hold / HOLD) }); }
        if (s.hold >= HOLD || o.tease === "nohold") { dk.moored = true; s.moored++; const p = 2 + Math.floor(r() * 5); s.passengers += p; s.atDock = null; s.hold = 0;
          ev.push({ type: "moored", id: dk.id, name: dk.name, boarded: p, tier: "æ2" }); }
      }
      // logs and cayucos: more of them as level rises, none among the manatees
      if (s.y + 5000 > s.next) { const yy = s.next + 5000;
        if (!inZone(yy) && !docks.some((d) => yy > d.y - 400 && yy < d.y + DOCKZ + 200)) { const wide = width(yy) > 900, w = width(yy) * 0.75;   // in the canyon they hug one bank and leave a channel
          const x = wide ? center(yy) + (r() * 2 - 1) * w / 2 : center(yy) + (r() < 0.5 ? -1 : 1) * (width(yy) / 2 - 150);
          s.obs.push({ y: yy, x, kind: r() < 0.6 ? "log" : "cayuco", vx: wide ? (r() * 2 - 1) * 40 : 0, met: false }); }
        s.next += (1200 + r() * 1100) / s.level; }
      for (const b of s.obs) { b.x += b.vx * dt; const bc = center(b.y), bh = width(b.y) / 2 - 80; if (Math.abs(b.x - bc) > bh) b.vx *= -1;
        const reach = b.kind === "log" ? 110 : 80;
        if (!b.met && Math.abs(b.y - s.y) < 70 && Math.abs(b.x - s.x) < reach) { b.met = true; s.speed *= 0.35; outcome(false, ev, "hit"); }
        else if (!b.met && b.y < s.y - 90) { b.met = true; outcome(true, ev); } }
      s.obs = s.obs.filter((b) => b.y > s.y - 1500);
      const end = docks[docks.length - 1];
      if (s.y >= end.y) { s.y = end.y; s.done = true;
        ev.push({ type: "arrive", t: +s.t.toFixed(2), met: s.met, clean: s.clean, moored: s.moored, passengers: s.passengers, manatee: s.manatee, level: s.level }); }
      return ev;
    }
    const snapshot = () => ({ frames: s.frames, y: +s.y.toFixed(2), x: +s.x.toFixed(3), level: +s.level.toFixed(4), met: s.met, clean: s.clean, moored: s.moored, manatee: s.manatee, passengers: s.passengers });
    return { state: s, step, snapshot, rate, opts: o };
  }

  /** autopilot({skill, care, holds}) · skill reads the water ahead; care slows for manatees; used by tests and films */
  function autopilot(g, { skill = 1, care = true, holds = true } = {}) {
    const s = g.state, c = center(s.y + 380), w = width(s.y + 380), half = w / 2 - 60;
    const dk = s.docks.find((d) => !d.moored && !d.end && s.y > d.y - 1500 && s.y < d.y + DOCKZ);
    let tx;
    if (dk && holds) tx = c + half - 180;
    else {
      const lanes = [-1, 0, 1].map((k) => c + k * Math.min(half - 70, 400)), look = 700 + 2200 * skill;
      let best = lanes[1], gap = -1;
      for (const lx of lanes) { const near = s.obs.filter((b) => !b.met && b.y > s.y && b.y - s.y < look && Math.abs(b.x - lx) < 140);
        const gp = near.length ? Math.min(...near.map((b) => b.y - s.y)) : look * 2; if (gp > gap + 1) { gap = gp; best = lx; } }
      tx = skill < 0.5 ? lanes[Math.floor(s.frames / 110) % 3] : best;
    }
    const d = tx - s.x - s.vx * 0.35;
    let hold = false;
    if (dk && holds && s.y > dk.y) hold = s.x > center(s.y) + width(s.y) / 2 - 60 - 320;
    if (care && (inZone(s.y) || inZone(s.y + 900)) && s.speed > VMAX * (MANATEE_MAX - 0.06)) hold = true;
    return { steer: Math.abs(d) < 12 ? 0 : Math.sign(d) * Math.min(1, Math.abs(d) / 160), hold };
  }

  const api = { createGame, autopilot, DOCKS, ZONE, L, VMAX, HOLD, MANATEE_MAX, TARGET, GAIN, WIN, width, center, inZone, version: "0.1.0" };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.IZABAL = api;
})(typeof window !== "undefined" ? window : globalThis);
