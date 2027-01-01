/*! RÆCE🏎️ · game.js · the rules, with no drawing and no clock.
 *  MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
 *  ORÆGN chassis: PÆGR (paegr.js 0.3.0) pages and signs; this file only decides.
 *  Highway 83 at night, Laredo → Boca Chica. Towns are real names; distances are art, not a map.
 *
 *  THE ADAPTIVE RULE (inspired by Michael Merzenich's research on adaptive practice; this is our own
 *  open version, not Scientific Learning's or Posit Science's method): after every car you meet, the road
 *  looks at your last 10 encounters. Clean pass rate above 80% → traffic gets denser and slower (harder);
 *  below 80% → lighter (easier). Rule: level += (rate − 0.80) × 0.25, kept between 0.5 and 2.0.
 *  It is here, in plain sight, so a student can read it, test it and fork it. Sourceware.
 */
(function (root) {
  "use strict";
  const TOWNS = [
    { id: "laredo", name: "Laredo", f: 0 }, { id: "zapata", name: "Zapata", f: 0.14, pit: true },
    { id: "roma", name: "Roma", f: 0.28 }, { id: "rgc", name: "Rio Grande City", f: 0.38, pit: true },
    { id: "mcallen", name: "McAllen", f: 0.55 }, { id: "donna", name: "Donna", f: 0.66, pit: true },
    { id: "harlingen", name: "Harlingen", f: 0.78 }, { id: "brownsville", name: "Brownsville", f: 0.9 },
    { id: "bocachica", name: "Boca Chica", f: 1, end: true },
  ];
  const SEG = 200, N = 1100, LEN = SEG * N;     // road: N segments of SEG units
  const VMAX = 5200;                             // units per second at full speed
  const HOLD = 1.2;                              // seconds of v| to sign a pit stop (æ2)
  const PIT = 5 * SEG * 4;                       // pit zone length after each pit town
  const TARGET = 0.8, GAIN = 0.25, WIN = 10;     // the adaptive rule, in numbers
  const LANES = [-0.66, 0, 0.66];

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function createGame(opts = {}) {
    const o = Object.assign({ seed: 83, tease: null }, opts);
    const r = rng(o.seed);
    // the road: runs of curves and hills, eased in and out
    const segs = []; let i = 0;
    while (i < N) {
      const n = 40 + Math.floor(r() * 80), curve = r() < 0.35 ? 0 : (r() * 2 - 1) * 4, hill = (r() * 2 - 1) * 40;
      for (let k = 0; k < n && i < N; k++, i++) { const e = Math.sin((k / n) * Math.PI);
        segs.push({ curve: curve * e, hill: hill * e }); }
    }
    let y = 0; for (const s of segs) { s.y1 = y; y += s.hill; s.y2 = y; }
    const towns = TOWNS.map((t) => Object.assign({}, t, { z: Math.round(t.f * (LEN - SEG * 10)), signed: false }));
    const s = {
      t: 0, frames: 0, z: 0, speed: 0, x: 0, fuel: 1, level: 1, done: false,
      cars: [], nextCar: 3000, outcomes: [], met: 0, clean: 0, crashes: 0, pits: 0,
      hold: 0, inPit: null, segs, towns, length: LEN,
    };
    const rate = () => (s.outcomes.length ? s.outcomes.filter(Boolean).length / s.outcomes.length : TARGET);

    function adapt(clean, ev) {
      s.outcomes.push(clean); if (s.outcomes.length > WIN) s.outcomes.shift();
      s.met++; if (clean) s.clean++; else s.crashes++;
      if (o.tease !== "noadapt" && s.outcomes.length >= 3) {          // tease: switch the rule off on purpose
        s.level = Math.max(0.5, Math.min(2, s.level + (rate() - TARGET) * GAIN));
      }
      ev.push({ type: clean ? "pass" : "crash", level: s.level, rate: rate() });
    }

    /** step(dt, {steer:-1..1, hold:boolean}) → events[]; v| brakes on the road and signs in the pits */
    function step(dt, input = {}) {
      const ev = []; if (s.done) return ev;
      s.frames++; s.t += dt;
      const seg = segs[Math.floor(s.z / SEG) % N];
      const steer = Math.max(-1, Math.min(1, input.steer || 0)), hold = !!input.hold;
      const fuelCap = s.fuel > 0 ? 1 : 0.35;
      const vmax = VMAX * fuelCap * (Math.abs(s.x) > 1 ? 0.45 : 1);    // off the asphalt: slow
      if (hold) s.speed = Math.max(0, s.speed - VMAX * 1.6 * dt); else s.speed = Math.min(vmax, s.speed + VMAX * 0.55 * dt);
      if (s.speed > vmax) s.speed = Math.max(vmax, s.speed - VMAX * dt);
      const sp = s.speed / VMAX;
      s.x += steer * 2.2 * dt * (0.3 + sp) - seg.curve * 0.0009 * sp * sp * 60 * dt; // curves push you out
      s.x = Math.max(-1.6, Math.min(1.6, s.x));
      s.z += s.speed * dt;
      s.fuel = Math.max(0, s.fuel - (s.speed * dt) / (LEN * 0.36));

      // pit zones: slow, right edge, hold v| → signed stop, fuel full
      const pt = towns.find((t) => t.pit && !t.signed && s.z > t.z && s.z < t.z + PIT);
      if (pt && s.inPit !== pt.id) { s.inPit = pt.id; s.hold = 0; ev.push({ type: "pitzone", id: pt.id }); }
      if (!pt && s.inPit) { ev.push({ type: "pitmissed", id: s.inPit, p: s.hold / HOLD }); s.inPit = null; s.hold = 0; }
      if (pt && s.x > 0.55) {
        const signing = (hold && s.speed < VMAX * 0.3) || o.tease === "nohold";
        if (signing) { s.hold += dt; ev.push({ type: "sign", id: pt.id, p: Math.min(1, s.hold / HOLD) }); }
        if (s.hold >= HOLD || o.tease === "nohold") {
          pt.signed = true; s.pits++; s.fuel = 1; s.inPit = null; s.hold = 0;
          ev.push({ type: "pit", id: pt.id, name: pt.name, tier: "æ2" });
        }
      }

      // traffic: spacing shrinks and their pace drops as level rises
      if (s.z + 9000 > s.nextCar) {
        const lane = LANES[Math.floor(r() * 3)];
        s.cars.push({ z: s.nextCar + 9000, x: lane, v: VMAX * (0.55 - 0.12 * (s.level - 1)) * (0.9 + r() * 0.2), met: false });
        s.nextCar += (3600 + r() * 3000) / s.level;
      }
      for (const c of s.cars) {
        c.z += c.v * dt;
        if (!c.met && Math.abs(c.z - s.z) < 120 && Math.abs(c.x - s.x) < 0.42) {
          c.met = true; s.speed *= 0.3; adapt(false, ev);
        } else if (!c.met && c.z < s.z - 120) { c.met = true; adapt(true, ev); }
      }
      s.cars = s.cars.filter((c) => c.z > s.z - 2000 && c.z < s.z + 40000);

      for (const t of towns) if (!t.passed && s.z >= t.z && !t.end) { t.passed = true; ev.push({ type: "town", id: t.id, name: t.name }); }
      if (s.z >= LEN - SEG * 10) {
        s.z = LEN - SEG * 10; s.done = true;
        ev.push({ type: "arrive", t: +s.t.toFixed(2), met: s.met, clean: s.clean, crashes: s.crashes, pits: s.pits, level: s.level });
      }
      return ev;
    }
    function snapshot() {
      return { frames: s.frames, z: +s.z.toFixed(2), x: +s.x.toFixed(4), level: +s.level.toFixed(4), met: s.met, clean: s.clean, pits: s.pits, fuel: +s.fuel.toFixed(4) };
    }
    return { state: s, step, snapshot, rate, opts: o };
  }

  /** autopilot({skill}): skill 1 reads traffic early; skill 0 barely looks. Used by tests and the film. */
  function autopilot(g, { skill = 1, holds = true } = {}) {
    const s = g.state, look = 1500 + 6000 * skill;
    const pitAhead = s.towns.find((t) => t.pit && !t.signed && s.z > t.z - 3000 && s.z < t.z + PIT);
    if (pitAhead && holds) {
      const inside = s.z > pitAhead.z;
      return { steer: s.x < 0.8 ? 1 : 0, hold: inside && s.x > 0.55 };
    }
    let best = s.x, bestGap = -1;
    for (const L of LANES) { const c = s.cars.filter((c) => !c.met && c.z > s.z && c.z - s.z < look && Math.abs(c.x - L) < 0.3);
      const gap = c.length ? Math.min(...c.map((c) => c.z - s.z)) : look * 2; if (gap > bestGap + 1) { bestGap = gap; best = L; } }
    if (skill < 0.5) best = LANES[(Math.floor(s.frames / 97)) % 3];          // a weak pilot picks lanes blindly
    const seg = s.segs[Math.floor(s.z / 200) % s.segs.length];
    const d = best - s.x + seg.curve * 0.02;
    return { steer: Math.abs(d) < 0.03 ? 0 : Math.sign(d) * Math.min(1, Math.abs(d) * 4), hold: false };
  }

  const api = { createGame, autopilot, TOWNS, SEG, N, LEN, VMAX, HOLD, TARGET, GAIN, WIN, LANES, version: "0.1.0" };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.RAECE = api;
})(typeof window !== "undefined" ? window : globalThis);
