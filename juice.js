/*! ORÆGN 🔊 juice.js 0.1.0 · game feel for GÆMR doors: music, sound, buzz, shake, sparks · MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
 *  Every note is code (Web Audio): no samples, no files. The music is a closed loop Bm–D–A–F♯m (+3 −5 −3 +5 = 0),
 *  B minor ↔ D major on one grid, with two layers: calma (pad, bass, pluck) and tensa (kick, hats, open filter).
 *  The door says how tense the moment is; this file only makes it felt. Model talks, rules decide: juice never
 *  reads or changes an outcome. Off with ?mute or the sound button (localStorage oraegn.sound = "0").
 *  Buzz: navigator.vibrate where the phone has it (Android). On iPhone Safari 18+ a hidden switch tap gives a light tick
 *  (best effort, untested on a real phone). Shake and sparks are drawn by the door with JUICE.fx.
 */
(function (root) {
  "use strict";
  const q = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(""); } })();
  const store = (() => { try { return root.localStorage; } catch (e) { return { getItem: () => null, setItem() {} }; } })();
  let on = !q.has("mute") && store.getItem("oraegn.sound") !== "0";
  const AC = root.AudioContext || root.webkitAudioContext;
  let ac = null, master = null, busM = null, busT = null, busS = null, filt = null, timer = null, nextT = 0, step16 = 0, tension = 0, holdOsc = null, holdG = null, verb = null;
  const BPM = 100, S16 = 60 / BPM / 4;
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  // chords as MIDI notes (root in bass octave), 4 bars each chord = 16-bar loop
  const LOOP = [{ r: 47, n: [59, 62, 66, 71] }, { r: 50, n: [57, 62, 66, 69] }, { r: 45, n: [57, 61, 64, 69] }, { r: 42, n: [57, 61, 66, 69] }];
  const ARP = [0, 2, 1, 3, 2, 1, 3, 2];

  function boot() {
    if (ac || !AC) return !!ac; try { ac = new AC(); } catch (e) { return false; }
    master = ac.createGain(); master.gain.value = on ? 0.8 : 0;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; master.connect(comp); comp.connect(ac.destination);
    // simple reverb: generated impulse (code, not a sample)
    verb = ac.createConvolver(); const len = ac.sampleRate * 2.2, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = 0.22; verb.connect(vg); vg.connect(master);
    filt = ac.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 900; filt.Q.value = 0.7; filt.connect(master); filt.connect(verb);
    busM = ac.createGain(); busM.gain.value = 0.55; busM.connect(filt);
    busT = ac.createGain(); busT.gain.value = 0; busT.connect(master);
    busS = ac.createGain(); busS.gain.value = 0.7; busS.connect(master); busS.connect(verb);
    return true;
  }
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function tone(bus, type, f, t, a, peak, d, f2) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
    env(g, t, a, peak, d); o.connect(g); g.connect(bus); o.start(t); o.stop(t + a + d + 0.05); }
  let noiseBuf = null;
  function noise(bus, t, d, peak, f, type = "highpass") { if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const x = noiseBuf.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.value = f; env(g, t, 0.002, peak, d); s.connect(b); b.connect(g); g.connect(bus); s.start(t); s.stop(t + d + 0.05); }

  function schedule() {
    while (nextT < ac.currentTime + 0.12) {
      const t = nextT, st = step16 % 256, bar = Math.floor(st / 16), ch = LOOP[Math.floor(bar / 4) % 4], b16 = st % 16;
      if (b16 === 0) { for (const n of ch.n) for (const det of [-6, 6]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = "sawtooth"; o.frequency.value = hz(n); o.detune.value = det; env(g, t, 0.6, 0.028, S16 * 16 - 0.3); o.connect(g); g.connect(busM); o.start(t); o.stop(t + S16 * 16 + 0.2); } }
      if (b16 === 0 || b16 === 10) tone(busM, "sine", hz(ch.r - 12 < 28 ? ch.r : ch.r - 12), t, 0.01, 0.34, S16 * 5);
      if (b16 % 2 === 0) { const n = ch.n[ARP[(b16 / 2) % 8]] + 12; tone(busM, "triangle", hz(n), t, 0.004, 0.09, 0.28); }
      // tensa layer
      if (b16 % 4 === 0) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); env(g, t, 0.002, 0.9, 0.2); o.connect(g); g.connect(busT); o.start(t); o.stop(t + 0.3); }
      noise(busT, t, b16 % 4 === 2 ? 0.09 : 0.03, b16 % 4 === 2 ? 0.16 : 0.07, 7000);
      if (b16 === 4 || b16 === 12) noise(busT, t, 0.14, 0.22, 1800, "bandpass");
      nextT += S16; step16++;
    }
  }
  function setTension(x) { tension = Math.max(0, Math.min(1, x)); if (!ac) return; const t = ac.currentTime;
    busT.gain.setTargetAtTime(tension * 0.55, t, 0.25); filt.frequency.setTargetAtTime(900 + tension * 4200, t, 0.3); }

  const SFX = {
    gate(t) { tone(busS, "triangle", hz(83), t, 0.005, 0.2, 0.25); tone(busS, "triangle", hz(90), t + 0.09, 0.005, 0.18, 0.35); },
    right(t) { [74, 78, 81, 86].forEach((m, i) => tone(busS, "triangle", hz(m), t + i * 0.06, 0.004, 0.24, 0.45)); tone(busS, "sine", hz(98), t + 0.24, 0.01, 0.08, 0.8); },
    wrong(t) { tone(busS, "sawtooth", 180, t, 0.01, 0.2, 0.38, 80); tone(busS, "square", 120, t, 0.01, 0.06, 0.3, 60); },
    missed(t) { tone(busS, "sine", 90, t, 0.005, 0.5, 0.25, 50); },
    link(t) { tone(busS, "square", 660, t, 0.003, 0.06, 0.07); tone(busS, "square", 660, t + 0.14, 0.003, 0.06, 0.07); },
    place(t) { noise(busS, t, 0.9, 0.08, 600, "bandpass"); },
    arrive(t) { [59, 62, 66, 71, 74].forEach((m, i) => tone(busS, "triangle", hz(m + 12), t + i * 0.09, 0.02, 0.18, 1.4)); },
    tap(t) { tone(busS, "sine", 880, t, 0.002, 0.06, 0.05); },
  };

  // buzz: vibrate where it exists; iPhone Safari 18+: a hidden <input switch> toggled by its label gives a light haptic tick
  let sw = null;
  function buzz(ms) { if (!on) return; try { if (root.navigator && navigator.vibrate) { navigator.vibrate(ms); return; } } catch (e) {}
    try { if (!sw && root.document && document.body) { const l = document.createElement("label"), i = document.createElement("input"); i.type = "checkbox"; i.setAttribute("switch", ""); l.appendChild(i);
        l.style.cssText = "position:fixed;left:-99px;top:-99px;opacity:0;pointer-events:none"; document.body.appendChild(l); sw = l; } if (sw) sw.click(); } catch (e) {} }

  // fx: shake + sparks, drawn by the door in its own canvas
  const fx = { shake: 0, parts: [],
    kick(a) { if (!RMQ()) this.shake = Math.max(this.shake, a); },
    burst(x, y, col, n = 26, sp = 220) { if (RMQ()) n = Math.min(n, 6); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (0.35 + Math.random());
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.7 + Math.random() * 0.5, t: 0, col }); } },
    offset(dt) { this.shake *= Math.pow(0.0015, dt); const s = this.shake; return s < 0.3 ? [0, 0] : [(Math.random() * 2 - 1) * s, (Math.random() * 2 - 1) * s]; },
    draw(cx, dt) { const P = this.parts; for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.life) { P.splice(i, 1); continue; }
      p.vy += 380 * dt; p.x += p.vx * dt; p.y += p.vy * dt; cx.globalAlpha = 1 - p.t / p.life; cx.fillStyle = p.col; cx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); } cx.globalAlpha = 1; } };
  function RMQ() { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }

  const api = {
    version: "0.1.0",
    get on() { return on; },
    /** call from a tap (iOS only starts audio inside a user gesture) */
    start() { if (!boot()) return false; if (ac.state === "suspended") ac.resume(); if (!timer) { nextT = ac.currentTime + 0.08; step16 = 0; timer = setInterval(schedule, 25); } return true; },
    stop() { if (timer) clearInterval(timer); timer = null; if (ac) setTension(0); this.hold(0); },
    toggle() { on = !on; store.setItem("oraegn.sound", on ? "1" : "0"); if (master) master.gain.setTargetAtTime(on ? 0.8 : 0, ac.currentTime, 0.05); return on; },
    tension: setTension,
    sfx(name) { if (!ac || !on || !SFX[name]) return; SFX[name](ac.currentTime + 0.005); },
    /** hold charge: a rising tone while v| fills (p 0..1); 0 stops it */
    hold(p) { if (!ac) return; const t = ac.currentTime;
      if (p > 0 && !holdOsc) { holdOsc = ac.createOscillator(); holdG = ac.createGain(); holdOsc.type = "triangle"; holdG.gain.value = 0; holdOsc.connect(holdG); holdG.connect(busS); holdOsc.start(); }
      if (holdOsc) { holdOsc.frequency.setTargetAtTime(220 * Math.pow(4, Math.min(1, p)), t, 0.03); holdG.gain.setTargetAtTime(p > 0 && on ? 0.05 + 0.07 * p : 0, t, 0.03); }
      if (p <= 0 && holdOsc) { const o = holdOsc; holdOsc = null; setTimeout(() => { try { o.stop(); } catch (e) {} }, 200); } },
    buzz, fx,
  };
  root.JUICE = api;
})(typeof window !== "undefined" ? window : globalThis);
