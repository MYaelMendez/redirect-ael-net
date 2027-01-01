/* GÆMR · gaemr.js 0.2.0 · two-thumb pad for the væwport · MIT © 2027 Yæl Méndez · #opensourceware
 *
 * What it is: the controller for GÆMR games, built for two thumbs on a phone.
 *   Left thumb  = steer (slide anywhere in the left half; where you touch down is center).
 *   Right thumb = v| (hold). In the games v| brakes, and at a dock, pit or ceiba it signs.
 *   ✋ Hand     = diestro · zurdo (mirrored) · ambi (either thumb: slide = steer, still = v|).
 *   🛞 Tilt     = optional, like an F1 wheel: turn the phone to steer, both thumbs stay free.
 * The same pad works inside a game page, or in the æ TV chassis, which sends it to the game
 * frame with postMessage ({gaemr:0, type:"input", steer, hold}). The game keeps its rules.
 * Safety: a hold only lives while messages keep coming (stale after 250 ms → released),
 * and only allowed origins are heard. The model never touches input.
 */
(function (root) {
  "use strict";
  const V = "0.2.0", STALE = 250, DEAD = 0.08;
  const ALLOW = ["https://tv.xn--l-3fa.app", "https://commandprompt-ae.static.hf.space", "https://xn--l-3fa.net", "https://lutheraninstitute.github.io", "https://commandprompt-oraegn.static.hf.space"];
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  const CSS = `.gmr{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;height:100%;min-height:128px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font:600 12px ui-monospace,Menlo,monospace;color:#E8B53A}
.gmr .z{position:relative;border:1.5px solid rgba(232,181,58,.55);border-radius:22px;background:rgba(14,14,12,.82);overflow:hidden;display:flex;align-items:center;justify-content:center}
.gmr .lab{position:absolute;top:8px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:center;gap:6px;opacity:.9;pointer-events:none;z-index:2}
.gmr .rail{position:absolute;left:14%;right:14%;top:50%;height:2px;background:rgba(232,181,58,.35)}
.gmr .knob{position:absolute;top:50%;left:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;border:2px solid #00f3ff;background:rgba(0,243,255,.12);transition:transform .05s linear}
.gmr .hand{position:absolute;bottom:8px;right:10px;z-index:3;border:1px solid rgba(232,181,58,.6);border-radius:10px;background:none;color:inherit;font:inherit;padding:2px 7px}
.gmr-ambi .z .v{position:absolute;top:50%;left:50%;width:76px;height:76px;margin:-38px 0 0 -38px;font-size:17px;border-width:2px}
.gmr .tilt{position:absolute;bottom:8px;left:10px;border:1px solid rgba(232,181,58,.6);border-radius:12px;background:none;color:inherit;font:16px system-ui;padding:3px 9px}
.gmr .tilt.on{background:#00f3ff;color:#0E0E0C;border-color:#00f3ff}
.gmr .v{width:min(96px,58%);margin-top:16px;aspect-ratio:1;border-radius:50%;border:3px solid #E8B53A;display:flex;align-items:center;justify-content:center;font:700 30px ui-monospace,Menlo,monospace;position:relative}
.gmr .v svg{position:absolute;inset:-9px;width:calc(100% + 18px);height:calc(100% + 18px);transform:rotate(-90deg)}
.gmr .v circle{fill:none;stroke:#E8B53A;stroke-width:4;stroke-dasharray:314;stroke-dashoffset:314}
.gmr .z.hold .v{background:#E8B53A;color:#0E0E0C}
.gmr .z.l.on{border-color:#00f3ff}`;

  function css() { if (document.getElementById("gmr-css")) return; const s = document.createElement("style"); s.id = "gmr-css"; s.textContent = CSS; document.head.appendChild(s); }

  /* pad(el, {onInput(steer, hold), holdMs, labels, hand}) → {destroy, state}
   * ✋ hand: "diestro" (steer left, v| right) · "zurdo" (mirrored) · "ambi" (either thumb:
   * slide = steer, stay still 180 ms = v|). Saved on the device as gaemr.mano. */
  const HANDS = ["diestro", "zurdo", "ambi"], HAND_LABEL = { diestro: "✋ diestro", zurdo: "✋ zurdo", ambi: "✋ ambi" };
  const getHand = () => { try { const h = localStorage.getItem("gaemr.mano"); return HANDS.indexOf(h) >= 0 ? h : "diestro"; } catch (_) { return "diestro"; } };
  function pad(el, o) {
    css(); o = o || {};
    const L = Object.assign({ steer: "◀ gira ▶", tilt: "🛞", v: "v| frena · firma", ambi: "desliza gira · quieto v|" }, o.labels || {});
    const holdMs = o.holdMs || 1200, st = { steer: 0, hold: false, tilt: false, hand: o.hand || getHand() };
    let tilt0 = null, raf = 0, h0 = 0, holders = 0; const steerers = new Map();
    const emit = () => o.onInput && o.onInput(st.steer, st.hold);
    const zS = `<div class="rail"></div><div class="knob"></div>`, zSV = `<div class="rail"></div><div class="v">v|<svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="50"/></svg></div><div class="knob"></div>`, zV = `<div class="v">v|<svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="50"/></svg></div>`;
    function render() {
      const h = st.hand, roles = h === "zurdo" ? ["v", "steer"] : h === "ambi" ? ["both", "both"] : ["steer", "v"];
      const zone = (r, i) => `<div class="z ${r === "v" ? "r" : "l"}" data-role="${r}"><div class="lab"><span>${r === "v" ? L.v : r === "both" ? (i ? "" : L.ambi) : L.steer}</span>` +
        `</div>${i === 0 ? `<button class="hand" type="button">${HAND_LABEL[h]}</button>` : ""}${r === "v" ? zV : r === "both" ? zSV : zS}` +
        `${r === "steer" || (r === "both" && i === 1) ? `<button class="tilt${st.tilt ? " on" : ""}" type="button" aria-label="inclinar para girar">${L.tilt}</button>` : ""}</div>`;
      el.innerHTML = `<div class="gmr gmr-${h}">${roles.map(zone).join("")}</div>`;
      const hv = h === "ambi" ? null : el.querySelector(".v"); if (hv) hv.id = "hold"; else el.insertAdjacentHTML("beforeend", `<i id="hold" hidden></i>`);
      el.querySelectorAll(".z").forEach(bind);
      el.querySelector(".hand").addEventListener("click", () => { st.hand = HANDS[(HANDS.indexOf(st.hand) + 1) % 3]; try { localStorage.setItem("gaemr.mano", st.hand); } catch (_) {} release(); render(); });
      const tb = el.querySelector(".tilt"); if (tb) tb.addEventListener("click", tiltToggle);
      show();
    }
    const show = () => el.querySelectorAll(".knob").forEach((k) => { k.style.transform = `translateX(${st.steer * (k.parentNode.clientWidth * 0.36)}px)`; });
    const ringTick = () => { const rs = el.querySelectorAll("circle"); if (!st.hold) { rs.forEach((r) => (r.style.strokeDashoffset = 314)); return; } const p = Math.min(1, (performance.now() - h0) / holdMs); rs.forEach((r) => (r.style.strokeDashoffset = 314 * (1 - p))); raf = requestAnimationFrame(ringTick); };
    const holdOn = (z) => { holders++; if (!st.hold) { st.hold = true; h0 = performance.now(); cancelAnimationFrame(raf); ringTick(); } z.classList.add("hold"); emit(); };
    const holdOff = (z) => { holders = Math.max(0, holders - 1); z.classList.remove("hold"); if (!holders) { st.hold = false; emit(); } };
    function release() { holders = 0; steerers.clear(); st.hold = false; if (!st.tilt) st.steer = 0; emit(); }
    function bind(z) {
      const role = z.dataset.role; const P = new Map(); // pointerId → {x0, y0, mode, t}
      z.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button")) return; e.preventDefault(); z.setPointerCapture(e.pointerId);
        const p = { x0: e.clientX, y0: e.clientY, mode: role === "both" ? "wait" : role, t: 0 }; P.set(e.pointerId, p);
        if (p.mode === "v") holdOn(z); else if (p.mode === "steer") { steerers.set(e.pointerId, 0); z.classList.add("on"); }
        else p.t = setTimeout(() => { if (p.mode === "wait") { p.mode = "v"; holdOn(z); } }, 180);
      });
      z.addEventListener("pointermove", (e) => {
        const p = P.get(e.pointerId); if (!p) return;
        if (p.mode === "wait" && Math.abs(e.clientX - p.x0) > 10) { clearTimeout(p.t); p.mode = "steer"; p.x0 = e.clientX; steerers.set(e.pointerId, 0); z.classList.add("on"); }
        if (p.mode !== "steer" || st.tilt) return; const d = (e.clientX - p.x0) / (z.clientWidth * 0.32); st.steer = Math.abs(d) < DEAD ? 0 : clamp(d); show(); emit();
      });
      const up = (e) => { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); clearTimeout(p.t);
        if (p.mode === "v") holdOff(z); else if (p.mode === "steer") { steerers.delete(e.pointerId); z.classList.remove("on"); if (!steerers.size && !st.tilt) { st.steer = 0; show(); emit(); } } };
      z.addEventListener("pointerup", up); z.addEventListener("pointercancel", up);
    }
    // 🛞 tilt: like a wheel held in both hands; the angle when you switch it on is center
    const ori = (e) => { const g = (screen.orientation && screen.orientation.angle) || 0; const a = g === 90 ? -e.beta : g === 270 || g === -90 ? e.beta : e.gamma; if (a == null) return; if (tilt0 == null) tilt0 = a; const d = (a - tilt0) / 28; st.steer = Math.abs(d) < DEAD ? 0 : clamp(d); show(); emit(); };
    async function tiltToggle() {
      if (st.tilt) { st.tilt = false; removeEventListener("deviceorientation", ori); st.steer = 0; render(); emit(); return; }
      try { const D = root.DeviceOrientationEvent; if (D && typeof D.requestPermission === "function" && (await D.requestPermission()) !== "granted") return; } catch (_) { return; }
      tilt0 = null; st.tilt = true; addEventListener("deviceorientation", ori); render();
    }
    render();
    return { state: st, setHand(h) { if (HANDS.indexOf(h) >= 0) { st.hand = h; release(); render(); } }, destroy() { removeEventListener("deviceorientation", ori); cancelAnimationFrame(raf); el.innerHTML = ""; } };
  }

  /* listen({set(steer, hold), id, controls}) for a game page: hears the chassis, says hello */
  function listen(o) {
    let t = 0, remote = false;
    addEventListener("message", (e) => {
      if (ALLOW.indexOf(e.origin) < 0) return; const m = e.data; if (!m || m.gaemr !== 0 || m.type !== "input") return;
      if (!remote) { remote = true; document.documentElement.dataset.gaemr = "remote"; o.onRemote && o.onRemote(); }
      t = performance.now(); o.set(clamp(+m.steer || 0), !!m.hold);
    });
    setInterval(() => { if (remote && t && performance.now() - t > STALE) { t = 0; o.set(0, false); } }, 100);
    if (root.parent !== root) try { root.parent.postMessage({ gaemr: 0, type: "hello", id: o.id, v: V, controls: o.controls || { steer: "axis", hold: "v|" } }, "*"); } catch (_) {}
    return { get remote() { return remote; } };
  }

  /* chassis(el, frameGetter, {labels}) for æ TV: pad → frame, sent at 20 Hz while anything is held */
  function chassis(el, getFrame, o) {
    let cur = { s: 0, h: false }, iv = 0;
    const send = () => { const f = getFrame(); if (!f || !f.contentWindow) return; let org; try { org = new URL(f.src).origin; } catch (_) { return; } f.contentWindow.postMessage({ gaemr: 0, type: "input", steer: cur.s, hold: cur.h }, org); };
    const p = pad(el, Object.assign({}, o, { onInput(s, h) { cur = { s, h }; send(); clearInterval(iv); if (s || h || p.state.tilt) iv = setInterval(send, 50); } }));
    return { destroy() { clearInterval(iv); p.destroy(); }, pad: p };
  }

  root.GAEMR = { version: V, pad, listen, chassis, ALLOW };
})(typeof window !== "undefined" ? window : globalThis);
