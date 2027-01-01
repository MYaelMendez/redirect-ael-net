/*! ZACAPA🛸 · game.js · the rules, with no drawing and no clock.
 *  MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
 *  Built on the ORÆGN chassis: PÆGR (paegr.js 0.3.0) pages and signs; this file only decides.
 *  Why a separate file: the same rules run in the browser and in node tests, so a replay
 *  with the same seed and the same inputs must end in the same state (tests/golden.json).
 *  Route A–Z: Atitlán (peace, the Eden) → Zacapa. Villages and distances are art, not a map.
 */
(function (root) {
  "use strict";
  const ROUTE = [
    { id: "atitlan", name: "Atitlán", es: "Lago de la paz", en: "Lake of peace", start: true },
    { id: "solola", name: "Sololá", es: "Clase bajo la ceiba", en: "Class under the ceiba" },
    { id: "tecpan", name: "Tecpán", es: "Código en kaqchikel", en: "Code in Kaqchikel" },
    { id: "chimal", name: "Chimaltenango", es: "Barriletes y sensores", en: "Kites and sensors" },
    { id: "antigua", name: "Antigua", es: "Volcanes al lado", en: "Volcanoes alongside" },
    { id: "guate", name: "Ciudad de Guatemala", es: "Puerta del campus", en: "Campus door" },
    { id: "sanarate", name: "Sanarate", es: "Taller de motores", en: "Engine workshop" },
    { id: "rancho", name: "El Rancho", es: "Río Motagua", en: "Motagua River" },
    { id: "zacapa", name: "Zacapa", es: "Dos ceibas, un Edén", en: "Two ceibas, one Eden", end: true },
  ];
  const W = 100;                 // world width in units; height per leg below
  const LEG = 260;               // distance between villages
  const HOLD = 1.6;              // seconds of v| hold to land (æ2)
  const RING = 11;               // beam radius around a class
  const SPEED = 38;              // units per second, northbound

  function rng(seed) {           // mulberry32: small, seeded, the same in every engine
    let a = seed >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  function createGame(opts = {}) {
    const o = Object.assign({ seed: 2027, tease: null }, opts);
    const r = rng(o.seed);
    const villages = ROUTE.map((v, i) => Object.assign({}, v, {
      y: i * LEG, x: v.start || v.end ? W / 2 : 22 + r() * 56, taught: false }));
    const clouds = [], sun = [];
    for (let y = 120; y < (ROUTE.length - 1) * LEG - 60; y += 38 + r() * 40) {
      const near = villages.some((v) => Math.abs(v.y - y) < 44);
      if (near) continue;
      if (r() < 0.62) clouds.push({ x: 8 + r() * 84, y, rad: 6 + r() * 6, hit: false });
      else sun.push({ x: 8 + r() * 84, y, got: false });
    }
    const s = {
      t: 0, x: W / 2, y: 0, energy: 1, students: 0, hits: 0,
      hold: 0, over: null, done: false, taught: 0, frames: 0,
      villages, clouds, sun, length: (ROUTE.length - 1) * LEG,
    };

    /** step(dt, {steer:-1..1, hold:boolean}) → events[] ; the only way state changes */
    function step(dt, input = {}) {
      const ev = [];
      if (s.done) return ev;
      s.frames++; s.t += dt;
      const steer = Math.max(-1, Math.min(1, input.steer || 0));
      s.x = Math.max(4, Math.min(W - 4, s.x + steer * 46 * dt));

      // over a class? the saucer hovers (slows) while the human holds v|
      const v = villages.find((v) => !v.taught && !v.start && Math.hypot(v.x - s.x, v.y - s.y) < RING);
      if (v && s.over !== v.id) { s.over = v.id; s.hold = 0; ev.push({ type: "over", id: v.id }); }
      if (!v && s.over) { ev.push({ type: "left", id: s.over, p: s.hold / HOLD }); s.over = null; s.hold = 0; }

      let speed = SPEED;
      if (v) {
        const holding = !!input.hold || o.tease === "nohold";   // tease: break the rule on purpose
        if (holding) { speed = SPEED * 0.08; s.hold += dt; ev.push({ type: "sign", id: v.id, p: Math.min(1, s.hold / HOLD) }); }
        else if (s.hold > 0) { s.hold = Math.max(0, s.hold - dt * 2); }
        if (s.hold >= HOLD || o.tease === "nohold") {
          v.taught = true; s.taught++; const n = 12 + Math.floor(s.energy * 18);
          s.students += n; s.energy = Math.min(1, s.energy + 0.15);
          ev.push({ type: "landed", id: v.id, name: v.name, students: n, tier: "æ2" });
          s.over = null; s.hold = 0;
        }
      }
      s.y += speed * dt;

      for (const c of clouds) if (!c.hit && Math.hypot(c.x - s.x, c.y - s.y) < c.rad + 3) {
        c.hit = true; s.hits++; s.energy = Math.max(0, s.energy - 0.22); ev.push({ type: "storm", energy: s.energy });
      }
      for (const u of sun) if (!u.got && Math.hypot(u.x - s.x, u.y - s.y) < 6) {
        u.got = true; s.energy = Math.min(1, s.energy + 0.12); ev.push({ type: "sun", energy: s.energy });
      }
      s.energy = Math.max(0, s.energy - dt * 0.004);

      if (s.y >= s.length) {
        s.y = s.length; s.done = true;
        ev.push({ type: "arrive", taught: s.taught, of: villages.length - 1, students: s.students, hits: s.hits });
      }
      return ev;
    }

    /** snapshot(): what a replay must reproduce exactly */
    function snapshot() {
      return { frames: s.frames, x: +s.x.toFixed(4), y: +s.y.toFixed(4), energy: +s.energy.toFixed(4),
        students: s.students, hits: s.hits, taught: villages.filter((v) => v.taught).map((v) => v.id) };
    }
    return { state: s, step, snapshot, opts: o };
  }

  /** autopilot: a fair pilot for tests and the film. Steers to the next class, avoids storms, holds v| over it. */
  function autopilot(g, { holds = true } = {}) {
    const s = g.state;
    const next = s.villages.find((v) => !v.taught && !v.start && v.y > s.y - RING);
    let target = next ? next.x : 50;
    if (!next || next.y - s.y > 70) {
      const storm = s.clouds.find((c) => !c.hit && c.y > s.y && c.y - s.y < 40 && Math.abs(c.x - s.x) < c.rad + 6);
      if (storm) target = storm.x > s.x ? storm.x - storm.rad - 10 : storm.x + storm.rad + 10;
    }
    const d = target - s.x;
    return { steer: Math.abs(d) < 0.6 ? 0 : Math.sign(d) * Math.min(1, Math.abs(d) / 6), hold: holds && s.over != null };
  }

  const api = { createGame, autopilot, ROUTE, W, LEG, HOLD, RING, version: "0.1.0" };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.ZACAPA = api;
})(typeof window !== "undefined" ? window : globalThis);
