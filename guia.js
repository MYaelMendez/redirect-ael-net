/*! ORÆGN 🎓 guia.js 0.2.0 · wætz and Asimov teach you to play · MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
 *  Asimov (the agent) flies first with the game's own tested autopilot, but never signs: v| is yours.
 *  wætz (your twin) explains each step in words; you repeat it, and the step is done only when the rules see it.
 *  Steps: 1 watch Asimov · 2 steer both ways · 3 hold v| 1.2 s · 4 the game's own goal, once.
 *  Shows on the first visit to each door, or with ?guia=1. Never with ?auto=1 or on æ TV (remote). Skippable.
 *  Model talks, rules decide: this file only reads inputs and game events; it changes no outcome.
 */
(function (root) {
  "use strict";
  const DEMO = 8, HOLD = 1.2, KEY = "oraegn.guia.";
  const GOALS = {
    zacapa: { ev: "landed", es: "Aterriza en un pueblo: sobre él, frena y mantén v|.", en: "Land on a village: over it, slow down, hold v|." },
    raece: { ev: "pit", es: "Entra a boxes en un pueblo: frena en la zona y mantén v|.", en: "Pit at a town: slow in the zone and hold v|." },
    izabal: { ev: "moored", es: "Atraca en un muelle: despacio sobre él y mantén v|.", en: "Dock at a pier: slow over it and hold v|." },
    motagua: { ev: "jade", es: "Haz jade: sobre la veta que brilla, frena y mantén v|.", en: "Make jade: over the glowing vein, slow, hold v|." },
    duo: { ev: "right", es: "Entra por la palabra en inglés correcta y firma con v|.", en: "Fly into the right English word and sign with v|." },
  };
  const EN = (() => { try { const q = new URLSearchParams(location.search); return q.get("lang") === "en" || (!q.get("lang") && /^en/.test(navigator.language || "")); } catch (e) { return false; } })();
  const W = EN ? {
    s1: "Asimov flies first. Watch the line. He never signs: v| is yours.", s2: "Your turn. Steer left and right.", s3: "Now hold v| until the bar fills.",
    done: "You know how to play. wætz and Asimov fly with you.", skip: "Skip", step: "step", signNote: "Asimov steers, you sign"
  } : {
    s1: "Asimov vuela primero. Mira la línea. Él nunca firma: v| es tuyo.", s2: "Tu turno. Gira a la izquierda y a la derecha.", s3: "Ahora mantén v| hasta llenar la barra.",
    done: "Ya sabes jugar. wætz y Asimov vuelan contigo.", skip: "Saltar", step: "paso", signNote: "Asimov guía, tú firmas"
  };
  // 0.2.0: goals for new doors come from /juegos.json ("guia" field), so a new game needs no edit here
  try { if (typeof fetch === "function") fetch("/juegos.json", { cache: "no-store" }).then((r) => r.json()).then((j) => { for (const g of (j && j.juegos) || [])
    if (g && g.guia && g.guia.ev && !GOALS[g.id]) GOALS[g.id] = { ev: String(g.guia.ev), es: String(g.guia.es || ""), en: String(g.guia.en || "") }; }).catch(() => {}); } catch (e) {}
  let st = null, el = null;
  const store = (() => { try { const s = root.localStorage; s.setItem(KEY + "t", "1"); s.removeItem(KEY + "t"); return s; } catch (e) { const m = {}; return { getItem: (k) => m[k] || null, setItem: (k, v) => (m[k] = v) }; } })();

  function wanted(id, auto) {
    let q; try { q = new URLSearchParams(location.search); } catch (e) { q = new URLSearchParams(""); }
    if (auto || q.get("auto") === "1" || q.get("guia") === "0") return false;
    if (root.document && document.documentElement.dataset.gaemr === "remote") return false;
    return q.get("guia") === "1" || !store.getItem(KEY + id);
  }
  function face(who) { // tiny line faces: wætz round jade robot with a smile · Asimov square head, two eyes, antenna
    return who === "waetz"
      ? '<svg viewBox="0 0 24 24" width="26" height="26"><circle cx="12" cy="12" r="9" fill="#2fd18a"/><rect x="6" y="8" width="12" height="6" rx="2" fill="#0E0E0C"/><path d="M9 11.5q3 2.2 6 0" stroke="#00f3ff" stroke-width="1.4" fill="none"/></svg>'
      : '<svg viewBox="0 0 24 24" width="26" height="26"><rect x="5" y="7" width="14" height="12" rx="1.5" fill="none" stroke="#F2E8CF" stroke-width="1.6"/><path d="M12 7V3" stroke="#F2E8CF" stroke-width="1.6"/><rect x="8" y="11" width="3" height="3" fill="#00f3ff"/><rect x="13" y="11" width="3" height="3" fill="#00f3ff"/></svg>';
  }
  function mount() {
    if (!root.document || el) return;
    const css = document.createElement("style");
    css.textContent = ".guia{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 6px);z-index:20;width:min(92vw,440px);box-sizing:border-box;display:flex;gap:10px;align-items:center;background:rgba(14,14,12,.92);border:1px solid #E8B53A;border-radius:14px;padding:9px 11px;color:#F2E8CF;font:14px/1.35 Georgia,serif}" +
      ".guia .t{flex:1}.guia .d{margin-top:5px;display:flex;gap:5px;align-items:center;font:11px ui-monospace,Menlo,monospace;opacity:.85}.guia .d i{width:8px;height:8px;border-radius:2px;border:1px solid #E8B53A;display:inline-block}.guia .d i.on{background:#E8B53A}.guia .d i.now{background:#00f3ff;border-color:#00f3ff}" +
      ".guia button{font:600 12px ui-monospace,Menlo,monospace;color:#E8B53A;background:none;border:1px solid rgba(232,181,58,.6);border-radius:10px;padding:4px 8px}.guia .bar{height:3px;background:#2a2a24;margin-top:5px;border-radius:2px}.guia .bar b{display:block;height:100%;width:0;background:#E8B53A;border-radius:2px}" +
      ".guia[hidden]{display:none!important}";
    document.head.appendChild(css);
    el = document.createElement("div"); el.className = "guia"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); el.hidden = true;
    el.innerHTML = '<span class="f"></span><div class="t"><div class="m"></div><div class="bar"><b></b></div><div class="d"></div></div><button type="button"></button>';
    el.querySelector("button").textContent = W.skip; el.querySelector("button").onclick = () => finish(true);
    document.body.appendChild(el);
  }
  function show() {
    if (!el || !st) return;
    const g = GOALS[st.id], msgs = [W.s1, W.s2, W.s3, EN ? g.en : g.es, W.done], who = st.step === 0 ? "asimov" : "waetz";
    el.querySelector(".f").innerHTML = face(who);
    el.querySelector(".m").textContent = (who === "asimov" ? "Asimov · " : "wætz · ") + msgs[st.step];
    const p = st.step === 0 ? st.t / DEMO : st.step === 1 ? ((st.left ? 0.5 : 0) + (st.right ? 0.5 : 0)) : st.step === 2 ? st.hold / HOLD : st.step >= 4 ? 1 : 0;
    el.querySelector(".bar b").style.width = Math.round(Math.max(0, Math.min(1, p)) * 100) + "%";
    el.querySelector(".d").innerHTML = [0, 1, 2, 3].map((i) => `<i class="${i < st.step ? "on" : i === st.step ? "now" : ""}"></i>`).join("") + ` ${W.step} ${Math.min(4, st.step + 1)}/4` + (st.step === 0 ? " · " + W.signNote : "");
    el.hidden = false;
  }
  function next() { st.step++; st.t = 0; st.hold = 0; if (st.step === 4) { store.setItem(KEY + st.id, "1"); setTimeout(() => finish(false), 2600); } show(); }
  function finish(skipped) { if (!st) return; store.setItem(KEY + st.id, skipped ? "skip" : "1"); st = null; if (el) el.hidden = true; }

  /** begin(id, auto) · call from the game's start() */
  function begin(id, auto) { if (!GOALS[id] || !wanted(id, auto)) { st = null; if (el) el.hidden = true; return false; }
    mount(); st = { id, step: 0, t: 0, hold: 0, left: false, right: false }; show(); return true; }
  /** input(human, autopilotFn, dt) → the input the game should get. Step 0: Asimov steers, nobody signs. */
  function input(human, ap, dt = 1 / 60) {
    if (!st) return human;
    st.t += dt;
    if (st.step === 0) { const a = ap ? ap() : { steer: 0 }; if (st.t >= DEMO) next(); else if (Math.floor(st.t * 4) !== Math.floor((st.t - dt) * 4)) show(); return { steer: a.steer || 0, hold: false }; }
    if (st.step === 1) { if (human.steer < -0.3 && !st.left) { st.left = true; show(); } if (human.steer > 0.3 && !st.right) { st.right = true; show(); } if (st.left && st.right) next(); }
    else if (st.step === 2) { st.hold = human.hold ? st.hold + dt : 0; if (st.hold >= HOLD) next(); else if (human.hold) show(); }
    return human;
  }
  /** event(e) · the game's own events; the goal step completes only on the rules' event */
  function event(e) { if (st && st.step === 3 && e && e.type === GOALS[st.id].ev) next(); }
  const api = { begin, input, event, GOALS, DEMO, HOLD, version: "0.2.0", _state: () => st, _reset: (id) => store.setItem(KEY + id, "") };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.GUIA = api;
})(typeof window !== "undefined" ? window : globalThis);
