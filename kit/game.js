/*! MI PUEBLO🧩 · game.js · el kit de ORÆGN para hacer tu propio juego · las reglas, sin dibujo y sin reloj.
 *  MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
 *
 *  ¿QUÉ ES ESTO? Un juego corto que ya funciona: vuelas un platillo sobre un pueblo real (foto de satélite en 3D)
 *  y visitas sus lugares. Está hecho para que lo cambies. Empieza por la parte «CAMBIA AQUÍ».
 *
 *  CÓMO SE JUEGA
 *   · Gira con el pulgar izquierdo (o ◀ ▶). Cada parada tiene un anillo: entra en él.
 *   · Frena y mantén v| 1.2 s para visitarla. Eso deja un recibo æ2: solo tú firmas, nadie más.
 *   · Si pasas sin firmar, la parada queda perdida.
 *
 *  REGLAS A LA VISTA (léelas, cámbialas, pruébalas con: node tests/test.js)
 *   1. Adaptación: nivel += (visitas de las últimas 10 − 0.80) × 0.25, entre 0.5 y 2.0. Más nivel = más rápido.
 *   2. Autoridad: una visita cuenta solo con v| sostenido 1.2 s, despacio (menos de 30% de la velocidad).
 *   3. Cuidado (opcional): en una parada con cuidado: true, ir a más de 40% de velocidad es falta.
 *  El modelo habla, las reglas deciden: nada fuera de este archivo cambia un resultado.
 */
(function (root) {
  "use strict";

  // ===================== CAMBIA AQUÍ =====================
  const PUEBLO = { id: "pueblo", nombre: "Zacapa", es: "el valle del Motagua", en: "the Motagua valley" };
  // x: de −700 (izquierda) a 700 (derecha) · y: de 0 (inicio) a 1 (final) · cuidado: despacio cerca
  const PARADAS = [
    { id: "parque", nombre: "Parque central", x: -320, y: 0.2, es: "La ceiba y la fuente", en: "The ceiba and the fountain" },
    { id: "mercado", nombre: "Mercado", x: 260, y: 0.38, es: "Quesadillas de Zacapa", en: "Zacapa quesadillas" },
    { id: "escuela", nombre: "Escuela", x: -120, y: 0.56, es: "Aquí aprendes computación", en: "You learn computing here" },
    { id: "rio", nombre: "Río Motagua", x: 380, y: 0.74, es: "Despacio: garzas en la orilla", en: "Slow: herons on the bank", cuidado: true },
    { id: "cerro", nombre: "El cerro", x: 0, y: 0.92, es: "Todo el valle desde arriba", en: "The whole valley from above" },
  ];
  const HOLD = 1.2;          // segundos de v| para firmar una visita
  const VMAX = 900;          // velocidad máxima (unidades por segundo)
  const ALCANCE = 170;       // qué tan cerca debes estar de la parada (radio del anillo)
  const ZONA = 1500;         // largo de la zona antes de cada parada donde puedes firmar
  // =======================================================

  const L = 12400, HALF = 760, TARGET = 0.8, GAIN = 0.25, WIN = 10, CUIDADO_MAX = 0.4;

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function createGame(opts = {}) {
    const o = Object.assign({ seed: 2027, tease: null }, opts), r = rng(o.seed);
    const stops = PARADAS.map((p, i) => Object.assign({}, p, { i, wy: Math.round(p.y * L), done: false, visited: false, wobble: (r() - 0.5) * 40 }));
    const s = { t: 0, frames: 0, x: 0, y: 0, vx: 0, speed: 0, level: 1, done: false, hold: 0, at: null, visits: 0, lost: 0, faults: 0, inCare: false, outcomes: [], stops, length: L };
    const rate = () => (s.outcomes.length ? s.outcomes.filter(Boolean).length / s.outcomes.length : TARGET);
    function outcome(ok, ev, type, extra = {}) { s.outcomes.push(ok); if (s.outcomes.length > WIN) s.outcomes.shift();
      if (o.tease !== "noadapt" && s.outcomes.length >= 3) s.level = Math.max(0.5, Math.min(2, s.level + (rate() - TARGET) * GAIN));
      ev.push(Object.assign({ type, level: s.level, rate: rate() }, extra)); }
    /** step(dt, {steer −1..1, hold}) → eventos */
    function step(dt, input = {}) {
      const ev = []; if (s.done) return ev; s.frames++; s.t += dt;
      const steer = Math.max(-1, Math.min(1, input.steer || 0)), hold = !!input.hold, vtop = VMAX * (0.7 + 0.3 * s.level);
      s.speed = hold ? Math.max(0, s.speed - VMAX * 1.4 * dt) : Math.min(vtop, s.speed + VMAX * 0.5 * dt);
      s.vx += (steer * 1000 - s.vx * 2.4) * dt; s.x = Math.max(-HALF, Math.min(HALF, s.x + s.vx * dt)); s.y += (s.speed + 70) * dt;
      const q = stops.find((p) => !p.done && s.y > p.wy - ZONA && s.y < p.wy);
      if (q && s.at !== q.i) { s.at = q.i; s.hold = 0; ev.push({ type: "parada", i: q.i, id: q.id, nombre: q.nombre }); }
      if (q) { const near = Math.abs(s.x - q.x) < ALCANCE;
        // regla 3 · cuidado: despacio cerca de una parada con cuidado
        const care = q.cuidado && s.speed > VMAX * CUIDADO_MAX && o.tease !== "nocare";
        if (care && !s.inCare) { s.inCare = true; s.faults++; outcome(false, ev, "falta", { i: q.i, nombre: q.nombre }); } if (!care) s.inCare = false;
        // regla 2 · autoridad: solo v| sostenido, despacio, dentro del anillo
        if (near && ((hold && s.speed < VMAX * 0.3) || o.tease === "nohold")) { s.hold += dt; ev.push({ type: "sign", i: q.i, p: Math.min(1, s.hold / HOLD) }); } else if (!near) s.hold = 0;
        if (near && (s.hold >= HOLD || o.tease === "nohold")) { q.done = q.visited = true; s.visits++; s.at = null; s.hold = 0;
          outcome(true, ev, "visita", { i: q.i, id: q.id, nombre: q.nombre, tier: "æ2" }); } }
      const missed = stops.find((p) => !p.done && s.y >= p.wy);
      if (missed) { missed.done = true; s.lost++; s.at = null; s.hold = 0; outcome(false, ev, "perdida", { i: missed.i, nombre: missed.nombre }); }
      if (s.y >= L) { s.y = L; s.done = true; ev.push({ type: "llega", t: +s.t.toFixed(2), visits: s.visits, of: stops.length, lost: s.lost, faults: s.faults, level: s.level }); }
      return ev;
    }
    const snapshot = () => ({ frames: s.frames, y: +s.y.toFixed(2), x: +s.x.toFixed(3), level: +s.level.toFixed(4), visits: s.visits, lost: s.lost, faults: s.faults });
    return { state: s, step, snapshot, rate, opts: o };
  }

  /** autopilot · el piloto de pruebas (y de Asimov en la guía): vuela a cada parada; holds=false nunca firma */
  function autopilot(g, { holds = true, careful = true } = {}) {
    const s = g.state, q = s.stops.find((p) => !p.done && s.y > p.wy - ZONA - 1400);
    let tx = 0, hold = false;
    if (q) { tx = q.x; if (holds && s.y > q.wy - ZONA && Math.abs(s.x - tx) < ALCANCE - 40) hold = true;
      if (careful && q.cuidado && s.y > q.wy - ZONA - 700 && s.speed > VMAX * 0.33) hold = true; }
    const d = tx - s.x - s.vx * 0.3;
    return { steer: Math.abs(d) < 10 ? 0 : Math.sign(d) * Math.min(1, Math.abs(d) / 150), hold };
  }

  const api = { createGame, autopilot, PUEBLO, PARADAS, L, HALF, HOLD, VMAX, ALCANCE, ZONA, TARGET, GAIN, WIN, version: "0.1.0" };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.KIT = api;
})(typeof window !== "undefined" ? window : globalThis);
